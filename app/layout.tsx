import type { Metadata } from 'next'
export const metadata: Metadata = {title:'MediaPopuli | Administration',robots:{index:false,follow:false},icons:{icon:'/assets/mediapopuli_logo_icon.png'}}
export default function RootLayout({children}:{children:React.ReactNode}) { return <html lang="fr"><head><link rel="stylesheet" href="/vendor/fonts/fonts.css"/></head><body>{children}</body></html> }
