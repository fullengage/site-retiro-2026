import { BrowserRouter as Router, Routes, Route, useLocation, Link, Navigate } from 'react-router-dom'
import { useEffect } from 'react'
import Navbar from './components/Navbar'
import Background from './components/Background'
import './styles/theme-cream.css'
import HomePage, { AdonaiLandingPage } from './pages/HomePage'
import EventPage from './pages/EventPage'
import EventsAdmin from './pages/EventsAdmin'
import GalleryPage from './pages/GalleryPage'
import DonationPage from './pages/DonationPage'
import SchedulePage from './pages/SchedulePage'
import NewsPage from './pages/NewsPage'
import NewsAdmin from './pages/NewsAdmin'
import RegistrationPage from './pages/RegistrationPage'
import RegistrationAdmin from './pages/RegistrationAdmin'
import AngelPortfolioPage from './pages/AngelPortfolioPage'
import GalleryAdmin from './pages/GalleryAdmin'
import DonationAdmin from './pages/DonationAdmin'
import ScheduleAdmin from './pages/ScheduleAdmin'
import TshirtOrdersAdmin from './pages/TshirtOrdersAdmin'
import ComingSoonPage from './pages/ComingSoonPage'
import DnaLandingPage from './pages/DnaLandingPage'
import AdminLayout from './components/AdminLayout'
import AuthGuard from './components/AuthGuard'

// Scroll to top on route change
function ScrollToTop() {
    const { pathname } = useLocation()
    useEffect(() => {
        window.scrollTo(0, 0)
    }, [pathname])
    return null
}

function AppContent() {
    const { pathname } = useLocation()
    const isAdmin = pathname.startsWith('/admin')
    const isComingSoon = pathname === '/em-breve'
    // Landing só do anúncio: sem menu do site, para o botão de inscrição ficar sozinho.
    const isCampaign = pathname === '/dna'
    // Tema claro café/creme nas páginas de evento (home, /evento/*, /inscricao)
    const isCream = !isCampaign && (pathname === '/' || pathname.startsWith('/evento/') || pathname === '/inscricao')

    return (
        <div className={`min-h-screen font-display ${isCampaign ? 'bg-[#FCF6E6] text-[#101F46]' : 'bg-holi-dark text-gray-100'} ${isCream ? 'theme-cream' : ''} selection:bg-holi-primary selection:text-white overflow-x-clip`}>
            {!isComingSoon && !isCream && !isCampaign && <Background />}
            {!isAdmin && !isComingSoon && !isCampaign && <Navbar />}

            <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/adonai" element={<AdonaiLandingPage />} />
                <Route path="/evento/:slug" element={<EventPage />} />
                <Route path="/galeria" element={<GalleryPage />} />
                <Route path="/doacoes" element={<DonationPage />} />
                <Route path="/cronograma" element={<SchedulePage />} />
                <Route path="/noticias" element={<NewsPage />} />
                <Route path="/inscricao" element={<RegistrationPage />} />
                <Route path="/dna" element={<DnaLandingPage />} />
                <Route path="/admin" element={<AdminLayout />}>
                    <Route index element={<NewsAdmin />} />
                    <Route path="dashboard" element={<Navigate to="/admin" replace />} />
                    <Route path="noticias" element={<NewsAdmin />} />
                    <Route path="eventos" element={<EventsAdmin />} />
                    <Route path="cronograma" element={<ScheduleAdmin />} />
                    <Route path="inscricoes" element={<RegistrationAdmin />} />
                    <Route path="camisetas" element={<TshirtOrdersAdmin />} />
                    <Route path="anjos" element={<AngelPortfolioPage />} />
                    <Route path="galeria" element={<GalleryAdmin />} />
                    <Route path="doacoes" element={<DonationAdmin />} />
                    <Route path="*" element={<Navigate to="/admin" replace />} />
                </Route>
                <Route path="/em-breve" element={<ComingSoonPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>

            {!isAdmin && !isComingSoon && !isCampaign && (
                <footer className="py-12 bg-holi-surface border-t border-white/10 relative z-10">
                    <div className="max-w-7xl mx-auto px-4 text-center">
                        <div className="font-marker text-2xl mb-8">RETIROS • COMUNIDADE VOZ DE DEUS</div>

                        <div className="flex flex-wrap justify-center gap-8 mb-8 font-mono text-sm uppercase tracking-widest text-gray-400">
                            <Link to="/galeria" className="hover:text-holi-primary transition-colors">Galeria</Link>
                            <Link to="/doacoes" className="hover:text-holi-secondary transition-colors">Doações</Link>
                            <Link to="/noticias" className="hover:text-holi-accent transition-colors">Notícias</Link>
                            <a href="/#informacoes" className="hover:text-white transition-colors">Cronograma</a>
                            <a href="/#sobre" className="hover:text-white transition-colors">Sobre Nós</a>
                        </div>

                        <p className="text-gray-500 text-sm">© 2026 Comunidade Voz de Deus. NH/SP.</p>
                    </div>
                </footer>
            )}
        </div>
    )
}

function App() {
    return (
        <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
            <ScrollToTop />
            <AppContent />
        </Router>
    )
}

export default App
