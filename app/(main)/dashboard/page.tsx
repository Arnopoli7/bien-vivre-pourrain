"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { useApp } from "@/lib/app-context"
import { commissionColors } from "@/lib/commission-colors"
import { getComptesRendus } from "@/lib/firebase/firestore"
import ChangePasswordModal from "@/components/ui/ChangePasswordModal"
import AnimationSaisonniere from "@/components/ui/AnimationSaisonniere"
import { getThemeActif } from "@/lib/calendrier-themes"
import type { CompteRendu } from "@/types"

// ── Couleur de la bande thème (annonce) ──────────────────────────────────────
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

// ── Palette page entière selon le thème (fond + titres) ─────────────────────
interface ThemePage {
  pageBg: string      // classe Tailwind fond de page
  titleColor: string  // couleur CSS inline h1
  subtitleColor: string
  cardBorder: string  // bordure légère des cartes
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

  const allProchainesReunions = [...reunions]
    .filter(r => r.date >= todayISO && aCommissionAcces(r.commissionId))
    .sort((a, b) => a.date.localeCompare(b.date) || a.heure.localeCompare(b.heure))

  const prochainesReunions = allProchainesReunions.slice(0, 3)

  const reunionsProches48h = allProchainesReunions.filter(r => {
    const dt = new Date(`${r.date}T${r.heure}:00`)
    return dt <= in48h
  })

  const comptesRendusValides = comptesRendus.filter(cr => cr.statut === "valide" && aCommissionAcces(cr.commissionId)).length

  return (
    <div
      className={`max-w-7xl mx-auto space-y-6 rounded-2xl p-1 transition-colors ${themePage?.pageBg ?? ""}`}
      style={themePage ? { minHeight: "calc(100vh - 8rem)" } : undefined}
    >
      {/* Animations saisonnières */}
      <AnimationSaisonniere themeId={themeActif?.id ?? null} />

      {/* Modal changement de mot de passe (1ère connexion) */}
      {showPasswordModal && currentUser && (
        <ChangePasswordModal
          user={currentUser}
          onClose={() => setShowPasswordModal(false)}
          onUpdate={updateUser}
        />
      )}

      {/* Strip thème saisonnier */}
      {themeActif && (
        <div className={`rounded-xl px-5 py-3 text-sm font-semibold text-center ${themeStripClasses[themeActif.couleur] ?? "bg-gray-100 text-gray-800"}`}>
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
            className="rounded-xl px-5 py-3 text-sm font-medium text-[#1A1A1A] flex items-center gap-2"
            style={{ backgroundColor: "#F2C94C" }}
          >
            ⚠️ Réunion dans moins de 48h — {commission?.nom ?? "—"} le{" "}
            {String(rDay).padStart(2, "0")}/{String(rMonth).padStart(2, "0")}/{rYear} à {r.heure} — {r.lieu}
          </div>
        )
      })}

      {/* Header */}
      <div>
        <h1
          className="text-2xl font-bold"
          style={{ color: themePage?.titleColor ?? "#1A1A1A" }}
        >
          Bonjour {prenom} 👋
        </h1>
        <p className="text-sm mt-1" style={{ color: themePage?.subtitleColor ?? "#6b7280" }}>
          Vous êtes connecté en tant que{" "}
          <span className="font-medium" style={{ color: themePage?.titleColor ?? "#B4432E" }}>
            {currentUser ? roleLabels[currentUser.role] : ""}
          </span>
        </p>
      </div>

      {/* Logo */}
      <img
        src="/logo.jpg"
        alt="Bien Vivre à Pourrain"
        style={{ width: "150px", margin: "16px auto", display: "block" }}
      />

      {/* LIGNE 1 — 3 compteurs cliquables */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Link href="/commissions" className="block">
          <div
            className="bg-white rounded-xl shadow-sm border p-6 hover:shadow-md transition-all cursor-pointer group"
            style={{ borderColor: themePage?.cardBorder ?? "#f3f4f6" }}
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-[#B4432E]/10 flex items-center justify-center text-2xl">🏛️</div>
              <div className="flex-1 min-w-0">
                <p className="text-3xl font-bold text-[#1A1A1A]">{commissionsVisibles.length}</p>
                <p className="text-sm text-gray-500">Commissions</p>
              </div>
              <span className="text-gray-300 group-hover:text-[#B4432E] transition-colors text-lg">→</span>
            </div>
          </div>
        </Link>

        <Link href="/calendrier" className="block">
          <div
            className="bg-white rounded-xl shadow-sm border p-6 hover:shadow-md transition-all cursor-pointer group"
            style={{ borderColor: themePage?.cardBorder ?? "#f3f4f6" }}
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-purple-50 flex items-center justify-center text-2xl">📅</div>
              <div className="flex-1 min-w-0">
                <p className="text-3xl font-bold text-[#1A1A1A]">{allProchainesReunions.length}</p>
                <p className="text-sm text-gray-500">Prochaines réunions</p>
              </div>
              <span className="text-gray-300 group-hover:text-[#B4432E] transition-colors text-lg">→</span>
            </div>
          </div>
        </Link>

        <Link href="/notes" className="block">
          <div
            className="bg-white rounded-xl shadow-sm border p-6 hover:shadow-md transition-all cursor-pointer group"
            style={{ borderColor: themePage?.cardBorder ?? "#f3f4f6" }}
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-[#5FAF5A]/10 flex items-center justify-center text-2xl">📝</div>
              <div className="flex-1 min-w-0">
                <p className="text-3xl font-bold text-[#1A1A1A]">{comptesRendusValides}</p>
                <p className="text-sm text-gray-500">Comptes rendus validés</p>
              </div>
              <span className="text-gray-300 group-hover:text-[#B4432E] transition-colors text-lg">→</span>
            </div>
          </div>
        </Link>
      </div>

      {/* LIGNE 2 — Prochaines réunions pleine largeur */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2
            className="text-lg font-semibold"
            style={{ color: themePage?.titleColor ?? "#1A1A1A" }}
          >
            Prochaines réunions
          </h2>
          <Link href="/calendrier" className="text-sm text-[#B4432E] hover:underline font-medium">
            Calendrier →
          </Link>
        </div>
        <div
          className="bg-white rounded-xl shadow-sm border overflow-hidden"
          style={{ borderColor: themePage?.cardBorder ?? "#f3f4f6" }}
        >
          {prochainesReunions.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-3xl mb-2">📅</p>
              <p className="text-gray-400 text-sm">Aucune réunion programmée</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-gray-100">
              {prochainesReunions.map(r => {
                const commission = commissions.find(c => c.id === r.commissionId)
                const borderColor = commissionColors[r.commissionId] ?? "#E0E0E0"
                const [rYear, rMonth, rDay] = r.date.split("-").map(Number)
                return (
                  <div key={r.id} className="flex items-stretch p-5">
                    <div className="w-1 rounded-full shrink-0 mr-4" style={{ backgroundColor: borderColor }} />
                    <div className="min-w-0">
                      {r.titre && (
                        <p className="text-sm font-semibold text-[#1A1A1A] leading-snug">{r.titre}</p>
                      )}
                      <p className={`leading-snug ${r.titre ? "text-xs text-gray-500 mt-0.5" : "text-sm font-semibold text-[#1A1A1A]"}`}>
                        {commission?.nom ?? "—"}
                      </p>
                      <p className="text-xs text-gray-600 mt-1 font-medium">
                        {String(rDay).padStart(2, "0")}/{String(rMonth).padStart(2, "0")}/{rYear} à {r.heure}
                      </p>
                      <p className="text-xs text-gray-400 mt-0.5 truncate">📍 {r.lieu}</p>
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
