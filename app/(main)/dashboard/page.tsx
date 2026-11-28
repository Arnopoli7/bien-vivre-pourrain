"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { useApp } from "@/lib/app-context"
import { getComptesRendus } from "@/lib/firebase/firestore"
import ChangePasswordModal from "@/components/ui/ChangePasswordModal"
import AnimationSaisonniere from "@/components/ui/AnimationSaisonniere"
import { getThemeActif } from "@/lib/calendrier-themes"
import type { CompteRendu } from "@/types"

// ── Couleur de la bande thème ─────────────────────────────────────────────────
const themeStripClasses: Record<string, string> = {
  rose:              "bg-pink-100 text-pink-800",
  bleu:              "bg-blue-100 text-blue-800",
  vert:              "bg-green-100 text-green-800",
  jaune:             "bg-yellow-100 text-yellow-800",
  rouge:             "bg-red-100 text-red-800",
  violet:            "bg-purple-100 text-purple-800",
  dore:              "bg-amber-100 text-amber-900",
  pastel:            "bg-lime-50 text-lime-800",
  multicolore:       "bg-violet-100 text-violet-800",
  orange:            "bg-orange-100 text-orange-800",
  "bleu-blanc-rouge":"bg-blue-50 text-blue-900",
  "rouge-vert":      "bg-green-50 text-red-800",
}

// ── Palette page entière selon le thème (fond + titres) ──────────────────────
interface ThemePage {
  pageBg: string
  titleColor: string
  subtitleColor: string
  cardBorder: string
}

const themePageConfig: Record<string, ThemePage> = {
  rose:              { pageBg: "bg-pink-50",    titleColor: "#be185d", subtitleColor: "#db2777", cardBorder: "#fbcfe8" },
  bleu:              { pageBg: "bg-blue-50",    titleColor: "#1d4ed8", subtitleColor: "#3b82f6", cardBorder: "#bfdbfe" },
  vert:              { pageBg: "bg-green-50",   titleColor: "#15803d", subtitleColor: "#16a34a", cardBorder: "#bbf7d0" },
  jaune:             { pageBg: "bg-yellow-50",  titleColor: "#92400e", subtitleColor: "#b45309", cardBorder: "#fef08a" },
  rouge:             { pageBg: "bg-red-50",     titleColor: "#b91c1c", subtitleColor: "#dc2626", cardBorder: "#fecaca" },
  violet:            { pageBg: "bg-purple-50",  titleColor: "#7e22ce", subtitleColor: "#9333ea", cardBorder: "#e9d5ff" },
  dore:              { pageBg: "bg-amber-50",   titleColor: "#92400e", subtitleColor: "#b45309", cardBorder: "#fde68a" },
  pastel:            { pageBg: "bg-lime-50",    titleColor: "#4d7c0f", subtitleColor: "#65a30d", cardBorder: "#d9f99d" },
  multicolore:       { pageBg: "bg-violet-50",  titleColor: "#6d28d9", subtitleColor: "#7c3aed", cardBorder: "#ddd6fe" },
  orange:            { pageBg: "bg-orange-50",  titleColor: "#c2410c", subtitleColor: "#ea580c", cardBorder: "#fed7aa" },
  "bleu-blanc-rouge":{ pageBg: "bg-blue-50",    titleColor: "#1e3a8a", subtitleColor: "#1d4ed8", cardBorder: "#bfdbfe" },
  "rouge-vert":      { pageBg: "bg-green-50",   titleColor: "#166534", subtitleColor: "#15803d", cardBorder: "#bbf7d0" },
}

const roleLabels: Record<string, string> = {
  maire:      "Maire",
  adjoint:    "Adjoint au Maire",
  conseiller: "Conseiller Municipal",
}

const MONTHS_SHORT = ["jan.", "fév.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."]
const DAYS_LONG    = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"]
const MONTHS_LONG  = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"]

export default function DashboardPage() {
  const { currentUser, commissions, reunions, aCommissionAcces, updateUser } = useApp()
  const commissionsVisibles = commissions.filter(c => aCommissionAcces(c.id))
  const [comptesRendus, setComptesRendus] = useState<CompteRendu[]>([])
  const [showPasswordModal, setShowPasswordModal] = useState(false)

  useEffect(() => {
    getComptesRendus().then(setComptesRendus).catch(console.error)
  }, [])

  useEffect(() => {
    if (currentUser?.motDePasseTemporaire) {
      setShowPasswordModal(true)
    }
  }, [currentUser])

  const themeActif = getThemeActif()
  const themePage = themeActif ? themePageConfig[themeActif.couleur] ?? null : null

  const now = new Date()
  const todayISO = now.toISOString().slice(0, 10)
  const in48h = new Date(now.getTime() + 48 * 60 * 60 * 1000)

  const prenom = currentUser?.nom.split(" ")[0] ?? ""
  const dateJourStr = `${DAYS_LONG[now.getDay()]} ${now.getDate()} ${MONTHS_LONG[now.getMonth()]} ${now.getFullYear()}`

  const allProchainesReunions = [...reunions]
    .filter(r => r.date >= todayISO && aCommissionAcces(r.commissionId))
    .sort((a, b) => a.date.localeCompare(b.date) || a.heure.localeCompare(b.heure))

  const prochainesReunions = allProchainesReunions.slice(0, 3)

  const reunionsProches48h = allProchainesReunions.filter(r => {
    const dt = new Date(`${r.date}T${r.heure}:00`)
    return dt <= in48h
  })

  const comptesRendusValides = comptesRendus.filter(
    cr => cr.statut === "valide" && aCommissionAcces(cr.commissionId)
  ).length

  // Couleurs par défaut (sans thème)
  const titleColor  = themePage?.titleColor  ?? "#B5452F"
  const cardBorder  = themePage?.cardBorder  ?? "#EDE9E3"

  return (
    <div
      className={`max-w-4xl mx-auto space-y-5 pb-10 transition-colors ${themePage?.pageBg ?? ""}`}
      style={themePage ? { minHeight: "calc(100vh - 8rem)" } : undefined}
    >
      {/* Animations saisonnières */}
      <AnimationSaisonniere themeId={themeActif?.id ?? null} />

      {/* Modal changement de mot de passe */}
      {showPasswordModal && currentUser && (
        <ChangePasswordModal
          user={currentUser}
          onClose={() => setShowPasswordModal(false)}
          onUpdate={updateUser}
        />
      )}

      {/* Strip thème saisonnier */}
      {themeActif && (
        <div className={`rounded-2xl px-5 py-3 text-sm font-semibold text-center ${themeStripClasses[themeActif.couleur] ?? "bg-gray-100 text-gray-800"}`}>
          <span className="mr-2 text-base">{themeActif.emoji}</span>
          {themeActif.texteBanniere}
          <span className="ml-2 text-base">{themeActif.emoji}</span>
        </div>
      )}

      {/* Bannières réunions dans moins de 48h */}
      {reunionsProches48h.map(r => {
        const commission = commissions.find(c => c.id === r.commissionId)
        const [rYear, rMonth, rDay] = r.date.split("-").map(Number)
        return (
          <div
            key={r.id}
            className="rounded-2xl px-5 py-3 text-sm font-medium text-amber-900 flex items-center gap-2"
            style={{ backgroundColor: "#FEF3C7", borderLeft: "4px solid #F5B301" }}
          >
            ⚠️ Réunion dans moins de 48h — {commission?.nom ?? "—"} le{" "}
            {String(rDay).padStart(2, "0")}/{String(rMonth).padStart(2, "0")}/{rYear} à {r.heure} — {r.lieu}
          </div>
        )
      })}

      {/* ── HERO ─────────────────────────────────────────────────────────────── */}
      <div
        className="relative rounded-2xl border overflow-hidden px-7 py-7 flex items-center justify-between gap-6"
        style={{
          background: "linear-gradient(135deg, #FDFBF7 0%, #FFF8F3 60%, #FFF5EE 100%)",
          borderColor: cardBorder,
          boxShadow: "0 1px 10px 0 rgba(181,69,47,0.08)",
        }}
      >
        {/* Cercle décoratif */}
        <div
          className="absolute -right-10 -top-10 w-44 h-44 rounded-full pointer-events-none"
          style={{ background: "radial-gradient(circle, rgba(181,69,47,0.12) 0%, transparent 70%)" }}
        />
        <div className="relative z-10">
          <p
            className="text-xs font-semibold uppercase tracking-widest mb-1.5"
            style={{ color: "#B5452F", opacity: 0.65 }}
          >
            {dateJourStr}
          </p>
          <h1
            className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight"
            style={{ color: themePage?.titleColor ?? "#1A1A1A" }}
          >
            Bonjour {prenom} 👋
          </h1>
          <p className="text-sm mt-2 text-gray-500">
            Connecté en tant que{" "}
            <span className="font-semibold" style={{ color: themePage?.titleColor ?? "#B5452F" }}>
              {currentUser ? (roleLabels[currentUser.role] ?? currentUser.role) : ""}
            </span>
          </p>
        </div>
        <img
          src="/logo.jpg"
          alt="Bien Vivre à Pourrain"
          className="relative z-10 w-20 h-20 sm:w-28 sm:h-28 object-contain flex-shrink-0 hidden sm:block"
          style={{ filter: "drop-shadow(0 2px 10px rgba(0,0,0,0.10))" }}
        />
      </div>

      {/* ── 3 CARTES STATISTIQUES ────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">

        {/* Commissions — rouge/brique */}
        <Link href="/commissions" className="block group">
          <div
            className="rounded-2xl overflow-hidden border hover:-translate-y-1 hover:shadow-xl transition-all duration-200 cursor-pointer"
            style={{ borderColor: cardBorder, boxShadow: "0 1px 6px rgba(0,0,0,0.05)" }}
          >
            <div className="bg-gradient-to-br from-[#B5452F] to-[#C85A3D] px-6 py-5 flex items-end justify-between">
              <p className="text-5xl font-extrabold text-white leading-none">{commissionsVisibles.length}</p>
              <span className="text-3xl" aria-hidden>🏛️</span>
            </div>
            <div className="bg-white px-6 py-3 flex items-center justify-between">
              <p className="text-sm font-semibold text-gray-700">Commissions</p>
              <span className="text-[#B5452F] text-sm font-bold opacity-0 group-hover:opacity-100 transition-opacity">→</span>
            </div>
          </div>
        </Link>

        {/* Réunions — jaune/doré */}
        <Link href="/calendrier" className="block group">
          <div
            className="rounded-2xl overflow-hidden border hover:-translate-y-1 hover:shadow-xl transition-all duration-200 cursor-pointer"
            style={{ borderColor: cardBorder, boxShadow: "0 1px 6px rgba(0,0,0,0.05)" }}
          >
            <div className="bg-gradient-to-br from-[#D4920A] to-[#F5C842] px-6 py-5 flex items-end justify-between">
              <p className="text-5xl font-extrabold text-white leading-none">{allProchainesReunions.length}</p>
              <span className="text-3xl" aria-hidden>📅</span>
            </div>
            <div className="bg-white px-6 py-3 flex items-center justify-between">
              <p className="text-sm font-semibold text-gray-700">Prochaines réunions</p>
              <span className="text-[#D4920A] text-sm font-bold opacity-0 group-hover:opacity-100 transition-opacity">→</span>
            </div>
          </div>
        </Link>

        {/* Comptes rendus — vert */}
        <Link href="/notes" className="block group">
          <div
            className="rounded-2xl overflow-hidden border hover:-translate-y-1 hover:shadow-xl transition-all duration-200 cursor-pointer"
            style={{ borderColor: cardBorder, boxShadow: "0 1px 6px rgba(0,0,0,0.05)" }}
          >
            <div className="bg-gradient-to-br from-[#3B6D11] to-[#5FA030] px-6 py-5 flex items-end justify-between">
              <p className="text-5xl font-extrabold text-white leading-none">{comptesRendusValides}</p>
              <span className="text-3xl" aria-hidden>📝</span>
            </div>
            <div className="bg-white px-6 py-3 flex items-center justify-between">
              <p className="text-sm font-semibold text-gray-700">Comptes rendus validés</p>
              <span className="text-[#3B6D11] text-sm font-bold opacity-0 group-hover:opacity-100 transition-opacity">→</span>
            </div>
          </div>
        </Link>

      </div>

      {/* ── PROCHAINES RÉUNIONS ──────────────────────────────────────────────── */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-bold tracking-tight" style={{ color: titleColor }}>
            Prochaines réunions
          </h2>
          <Link href="/calendrier" className="text-sm font-medium hover:underline" style={{ color: "#B5452F" }}>
            Voir le calendrier →
          </Link>
        </div>

        <div
          className="bg-white rounded-2xl border overflow-hidden"
          style={{ borderColor: cardBorder, boxShadow: "0 1px 6px rgba(0,0,0,0.05)" }}
        >
          {prochainesReunions.length === 0 ? (
            <div className="py-14 text-center">
              <p className="text-3xl mb-2">📅</p>
              <p className="text-gray-400 text-sm">Aucune réunion programmée</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-50">
              {prochainesReunions.map(r => {
                const commission = commissions.find(c => c.id === r.commissionId)
                const [, rMonth, rDay] = r.date.split("-").map(Number)
                const monthShort = MONTHS_SHORT[rMonth - 1]
                return (
                  <div
                    key={r.id}
                    className="flex items-center gap-4 px-5 py-4 hover:bg-[#FDFBF7] transition-colors"
                  >
                    {/* Bloc date */}
                    <div
                      className="flex-shrink-0 w-12 rounded-xl text-center py-2"
                      style={{ backgroundColor: "#B5452F" }}
                    >
                      <p className="text-white text-xl font-extrabold leading-none">{String(rDay).padStart(2, "0")}</p>
                      <p className="text-white text-[10px] uppercase font-semibold leading-none mt-0.5 opacity-85">{monthShort}</p>
                    </div>
                    {/* Infos réunion */}
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-gray-800 leading-snug truncate">
                        {r.titre || commission?.nom || "—"}
                      </p>
                      {r.titre && (
                        <p className="text-xs text-gray-400 leading-snug truncate">{commission?.nom}</p>
                      )}
                      <div className="flex items-center gap-3 mt-0.5">
                        <span className="text-xs text-gray-500">🕐 {r.heure}</span>
                        <span className="text-xs text-gray-400 truncate">📍 {r.lieu}</span>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
