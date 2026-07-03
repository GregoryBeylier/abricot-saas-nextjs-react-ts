import { NextRequest, NextResponse } from 'next/server'

// POST /api/generate-tasks
// Reçoit un prompt, envoie à Mistral, retourne une liste de tâches structurées
export async function POST(req: NextRequest) {
  const { prompt } = await req.json()

  if (!prompt) {
    return NextResponse.json({ error: 'Prompt manquant' }, { status: 400 })
  }

  const apiKey = process.env.MISTRAL_API_KEY
  if (!apiKey) {
    return NextResponse.json({ error: 'Clé API manquante' }, { status: 500 })
  }

  const response = await fetch('https://api.mistral.ai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'mistral-small-latest',
      messages: [
        {
          role: 'user',
          content: `Tu es un assistant de gestion de projet expert. Ton rôle est de décomposer n'importe quelle demande — qu'elle soit technique, créative, organisationnelle, marketing, événementielle ou autre — en tâches concrètes et actionnables.

Demande : "${prompt}"

Règles strictes :
- Adapte-toi au domaine de la demande (dev, marketing, événement, rédaction, etc.)
- Chaque tâche doit être UNIQUE et couvrir un aspect différent
- Aucune répétition : ne reformule pas la même tâche avec des mots différents
- Sois spécifique et actionnable : "Rédiger les posts Instagram pour le lancement" plutôt que "Faire les réseaux sociaux"
- Entre 4 et 8 tâches maximum
- Si la demande est simple, génère moins de tâches plutôt que d'en inventer
- Les titres doivent être clairs et compréhensibles sans contexte

Retourne UNIQUEMENT un tableau JSON valide contenant des objets avec exactement deux champs :
- "title" : titre court et spécifique (string, max 60 caractères)
- "description" : ce que la tâche implique concrètement en 1 phrase (string)

La réponse doit commencer par [ et finir par ]. Aucun texte avant ou après. Aucun markdown.`,
        },
      ],
    }),
  })

  const data = await response.json()

  if (!response.ok) {
    console.error('Erreur Mistral:', JSON.stringify(data, null, 2))
    return NextResponse.json({ error: 'Erreur Mistral', raw: data }, { status: 500 })
  }

  // Extraire le texte de la réponse Mistral
  const text = data?.choices?.[0]?.message?.content ?? ''

  if (!text) {
    return NextResponse.json({ error: 'Réponse vide de Mistral', raw: data }, { status: 500 })
  }

  try {
    // Nettoyer le texte au cas où Mistral ajoute des backticks
    const cleaned = text.replace(/```json|```/g, '').trim()
    const tasks = JSON.parse(cleaned)
    return NextResponse.json({ tasks })
  } catch {
    return NextResponse.json({ error: 'Réponse IA invalide', raw: text }, { status: 500 })
  }
}
