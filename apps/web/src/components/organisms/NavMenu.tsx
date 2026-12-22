import type { ReactNode } from 'react'
import { Link, NavLink } from 'react-router'
import { FeedIcon } from '../atoms/icons/FeedIcon'
import { InfoIcon } from '../atoms/icons/InfoIcon'
import { LoginIcon } from '../atoms/icons/LoginIcon'
import { LogoutIcon } from '../atoms/icons/LogoutIcon'
import { ProfileIcon } from '../atoms/icons/ProfileIcon'
import { Logo } from '../atoms/Logo'

type NavMenuProps = {
  isLoggedIn: boolean
  onLogout: () => void
}

const focus = 'rounded-lg focus-visible:outline-2 focus-visible:outline-primary'
const item = 'flex flex-col items-center gap-2 px-2 py-2 text-center text-base sm:text-lg lg:text-xl'
const link = `${item} ${focus} cursor-pointer hover:text-ink`

/** Barra inferior nas telas pequenas; coluna lateral a partir de `lg`. */
export function NavMenu({ isLoggedIn, onLogout }: NavMenuProps) {
  return (
    <div className="flex flex-col items-center gap-10 lg:w-44 lg:shrink-0 lg:gap-20 lg:rounded-lg lg:bg-surface lg:px-4 lg:py-10">
      <Logo />
      <div className="flex flex-col items-center gap-10 lg:w-full">
        <Link
          to={isLoggedIn ? '/publicar' : '/login'}
          className={`border border-primary px-8 py-3 text-xl text-primary hover:bg-white/10 lg:w-full lg:px-2 lg:text-center ${focus}`}
        >
          Publicar
        </Link>
        <nav
          aria-label="Principal"
          className="fixed inset-x-0 bottom-0 z-10 rounded-t-lg bg-surface px-4 py-3 shadow-2xl lg:static lg:bg-transparent lg:p-0 lg:shadow-none"
        >
          <ul className="flex flex-wrap items-center justify-between lg:flex-col lg:flex-nowrap lg:gap-10">
            <li>
              <NavLink to="/" end className={({ isActive }) => `${link} ${isActive ? 'text-ink' : 'text-muted'}`}>
                <FeedIcon />
                Feed
              </NavLink>
            </li>
            <Disabled icon={<ProfileIcon />} label="Perfil" />
            <Disabled icon={<InfoIcon />} label="Sobre nós" />
            <li>
              {isLoggedIn ? (
                <button type="button" onClick={onLogout} className={`${link} text-muted`}>
                  <LogoutIcon />
                  Sair
                </button>
              ) : (
                <Link to="/login" className={`${link} text-muted`}>
                  <LoginIcon />
                  Login
                </Link>
              )}
            </li>
          </ul>
        </nav>
      </div>
    </div>
  )
}

/** Página que ainda não existe. */
function Disabled({ icon, label }: { icon: ReactNode; label: string }) {
  return (
    <li>
      <span aria-disabled="true" className={`${item} cursor-default text-muted`}>
        {icon}
        {label}
      </span>
    </li>
  )
}
