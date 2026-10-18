"use client"

import { useEffect, useState, useMemo } from "react"
import { getAnimationsActives } from "@/lib/firebase/firestore"

// Particules selon le thème
const PARTICULES: Record<string, { symboles: string[]; nb: number }> = {
  "octobre-rose":  { symboles: ["🌸", "🎀", "🌺"], nb: 18 },
  "halloween":     { symboles: ["🦇", "🕸️", "🎃"], nb: 14 },
  "fin-annee":     { symboles: ["❄️", "⛄", "🎄"], nb: 20 },
  "bonne-annee":   { symboles: ["🎉", "🎊", "✨"], nb: 20 },
  "valentin":      { symboles: ["❤️", "💕", "💝"], nb: 16 },
  "paques":        { symboles: ["🐣", "🌸", "🐰"], nb: 14 },
  "noël":          { symboles: ["❄️", "⭐", "🎁"], nb: 20 },
  "nationale":     { symboles: ["🎆", "✨", "🌟"], nb: 16 },
  "musique":       { symboles: ["🎵", "🎶", "🎸"], nb: 14 },
}

// Alias pour les IDs du calendrier
const ID_VERS_CLE: Record<string, string> = {
  "octobre-rose": "octobre-rose",
  "halloween":    "halloween",
  "fin-annee":    "fin-annee",
  "bonne-annee":  "bonne-annee",
  "valentin":     "valentin",
  "paques":       "paques",
  "nationale":    "nationale",
  "musique":      "musique",
}

interface Particule {
  id: number
  symbole: string
  left: number       // %
  delay: number      // s
  duree: number      // s
  taille: number     // em
  balancement: number // deg
}

function genererParticules(symboles: string[], nb: number): Particule[] {
  return Array.from({ length: nb }, (_, i) => ({
    id: i,
    symbole: symboles[i % symboles.length],
    left: Math.round(Math.random() * 95),
    delay: parseFloat((Math.random() * 8).toFixed(2)),
    duree: parseFloat((6 + Math.random() * 6).toFixed(2)),
    taille: parseFloat((0.9 + Math.random() * 0.8).toFixed(2)),
    balancement: Math.round(10 + Math.random() * 20),
  }))
}

interface Props {
  themeId: string | null
}

export default function AnimationSaisonniere({ themeId }: Props) {
  const [actif, setActif] = useState<boolean | null>(null)

  useEffect(() => {
    getAnimationsActives()
      .then(setActif)
      .catch(() => setActif(true))
  }, [])

  const cle = themeId ? ID_VERS_CLE[themeId] ?? null : null
  const config = cle ? PARTICULES[cle] ?? null : null

  const particules = useMemo<Particule[]>(() => {
    if (!config) return []
    return genererParticules(config.symboles, config.nb)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cle])

  if (!actif || !config || particules.length === 0) return null

  return (
    <>
      <style>{`
        @keyframes tomber {
          0%   { transform: translateY(-60px) rotate(0deg); opacity: 0; }
          10%  { opacity: 1; }
          90%  { opacity: 0.8; }
          100% { transform: translateY(100vh) rotate(360deg); opacity: 0; }
        }
        @keyframes voler {
          0%   { transform: translateX(0) translateY(0) rotate(0deg); opacity: 0; }
          5%   { opacity: 1; }
          50%  { transform: translateX(60px) translateY(-30px) rotate(20deg); }
          100% { transform: translateX(120px) translateY(10px) rotate(0deg); opacity: 0; }
        }
        .anim-tomber {
          animation: tomber var(--duree) var(--delay) infinite linear;
        }
        .anim-voler {
          animation: voler var(--duree) var(--delay) infinite ease-in-out;
        }
      `}</style>
      <div
        aria-hidden="true"
        style={{
          position: "fixed",
          inset: 0,
          pointerEvents: "none",
          zIndex: 5,
          overflow: "hidden",
        }}
      >
        {particules.map(p => {
          const estChauveSouris = cle === "halloween"
          return (
            <span
              key={p.id}
              className={estChauveSouris ? "anim-voler" : "anim-tomber"}
              style={{
                position: "absolute",
                top: estChauveSouris ? `${20 + Math.random() * 40}%` : "-40px",
                left: `${p.left}%`,
                fontSize: `${p.taille}em`,
                lineHeight: 1,
                userSelect: "none",
                ["--duree" as string]: `${p.duree}s`,
                ["--delay" as string]: `${p.delay}s`,
                opacity: 0,
              }}
            >
              {p.symbole}
            </span>
          )
        })}
      </div>
    </>
  )
}
