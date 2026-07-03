import { redirect } from 'next/navigation'

// Page racine : redirige toujours vers la page de connexion
export default function Home() {
  redirect('/login')
}
