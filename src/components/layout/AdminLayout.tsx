import {
  Building2,
  LayoutDashboard,
  Newspaper,
  Search,
  Settings,
  Shield,
  Tags,
  Users,
} from 'lucide-react'
import { SidebarLayout } from './SidebarLayout'

export function AdminLayout() {
  return (
    <SidebarLayout
      title="Administração"
      homeTo="/admin"
      items={[
        { to: '/admin', label: 'Visão geral', icon: <LayoutDashboard className="h-4 w-4" />, end: true },
        { to: '/admin/empresas', label: 'Empresas', icon: <Building2 className="h-4 w-4" /> },
        { to: '/admin/avaliacoes', label: 'Avaliações', icon: <Shield className="h-4 w-4" /> },
        { to: '/admin/usuarios', label: 'Usuários', icon: <Users className="h-4 w-4" /> },
        { to: '/admin/buscas', label: 'Buscas e contatos', icon: <Search className="h-4 w-4" /> },
        { to: '/admin/categorias', label: 'Categorias', icon: <Tags className="h-4 w-4" /> },
        { to: '/admin/noticias', label: 'Notícias', icon: <Newspaper className="h-4 w-4" /> },
        { to: '/admin/configuracoes', label: 'Configurações', icon: <Settings className="h-4 w-4" /> },
      ]}
    />
  )
}
