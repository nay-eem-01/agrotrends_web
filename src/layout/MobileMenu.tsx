import { useT } from '../lib/i18n'
import { ChatCircleText, ClipboardText, Compass, List, MagnifyingGlass, Newspaper, NotePencil, Plus, PottedPlant, Sparkle, Tag, Users } from '@phosphor-icons/react'
import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { cn } from 'cn'
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { buttonClass } from '../ui/Button'

/**
 * Below 1024px the bar has no room for the destinations, so a menu button opens them in a sheet: every page the
 * desktop bar links to, plus asking and signing in.
 */
export function MobileMenu({ signedIn, anonymous }: { signedIn: boolean; anonymous: boolean }) {
  const t = useT()
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)
  const row = ({ isActive }: { isActive: boolean }) =>
    cn(
      'flex h-12 items-center gap-3 rounded-full px-4 text-base transition-colors duration-150',
      isActive ? 'bg-secondary font-semibold text-primary' : 'text-foreground hover:bg-muted',
    )

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger className="flex size-11 items-center justify-center rounded-full text-muted-foreground hover:text-foreground md:hidden">
        <List size={24} aria-hidden="true" />
        <span className="sr-only">{t('Menu')}</span>
      </SheetTrigger>
      <SheetContent side="right" closeLabel={t('Close')} className="w-[min(20rem,85vw)] gap-0 overflow-y-auto p-4 pt-5">
        <SheetTitle className="px-3 font-sans text-base font-semibold">{t('Menu')}</SheetTitle>
        <nav aria-label={t('Menu')} className="mt-6 flex flex-col gap-1">
          <NavLink to="/" end onClick={close} className={row}>
            <Compass size={20} aria-hidden="true" />
            {t('Discover')}
          </NavLink>
          <NavLink to="/questions" onClick={close} className={row}>
            <ChatCircleText size={20} aria-hidden="true" />
            {t('Questions')}
          </NavLink>
          <NavLink to="/stories" onClick={close} className={row}>
            <Newspaper size={20} aria-hidden="true" />
            {t('Stories')}
          </NavLink>
          <NavLink to="/guides" onClick={close} className={row}>
            <PottedPlant size={20} aria-hidden="true" />
            {t('Grow guides')}
          </NavLink>
          {signedIn && (
            <NavLink to="/me/plans" onClick={close} className={row}>
              <ClipboardText size={20} aria-hidden="true" />
              {t('My plans')}
            </NavLink>
          )}
          <NavLink to="/advisor" onClick={close} className={row}>
            <Sparkle size={20} aria-hidden="true" />
            {t('AI advisor')}
          </NavLink>
          <NavLink to="/write" onClick={close} className={row}>
            <NotePencil size={20} aria-hidden="true" />
            {t('Write')}
          </NavLink>
          <NavLink to="/topics" onClick={close} className={row}>
            <Tag size={20} aria-hidden="true" />
            {t('Explore topics')}
          </NavLink>
          {signedIn && (
            <Link to="/library?tab=following" onClick={close} className={row({ isActive: false })}>
              <Users size={20} aria-hidden="true" />
              {t('Following')}
            </Link>
          )}
          <NavLink to="/search" onClick={close} className={row}>
            <MagnifyingGlass size={20} aria-hidden="true" />
            {t('Search')}
          </NavLink>
        </nav>
        <div className="mt-6 flex flex-col gap-2 border-t border-border pt-6">
          {signedIn && (
            <Link to="/questions/ask" onClick={close} className={buttonClass('primary', 'md', 'w-full')}>
              <Plus size={18} aria-hidden="true" />
              {t('Ask a question')}
            </Link>
          )}
          {anonymous && (
            <>
              <Link to="/sign-up" onClick={close} className={buttonClass('primary', 'md', 'w-full')}>
                {t('Get started')}
              </Link>
              <Link to="/sign-in" onClick={close} className={buttonClass('secondary', 'md', 'w-full')}>
                {t('Sign in')}
              </Link>
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
