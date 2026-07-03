import logo from '@/public/logo.svg'
import Image from 'next/image'
import { StaticImageData } from 'next/image'

export default function AuthLayout({
  image,
  children,
}: {
  image: StaticImageData
  children: React.ReactNode
}) {
  return (
    // Conteneur global : formulaire à gauche (login/register), illustration à droite
    <div className="flex h-screen ">
      {/* Section formulaire — logo + contenu passé en children (login ou register) */}
      <div className="w-full min-w-0 md:w-2/5 md:min-w-[300px] bg-gray-50 flex flex-col items-center justify-between px-4 py-8 md:p-10">
        <div className="relative w-[200px] h-[50px] mt-6 md:mt-10 mb-8">
          <Image src={logo} alt="logo" fill className="object-contain" />
        </div>
        {children}
      </div>

      {/* Section illustration — masquée sur mobile */}
      <div className="w-3/5 relative hidden md:block">
        <Image src={image} alt="illustration" fill className="object-cover" />
      </div>
    </div>
  )
}
