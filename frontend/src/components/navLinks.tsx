import { Button, NavLink } from '@mantine/core'
import { Link, useMatchRoute } from '@tanstack/react-router'

type NavLinksProps = {
  variant: 'header' | 'navbar'
  onNavigate?: () => void
}

export function NavLinks({ variant, onNavigate }: NavLinksProps) {
  const matchRoute = useMatchRoute()
  const statsActive = Boolean(matchRoute({ to: '/' }))
  const playersActive = Boolean(matchRoute({ to: '/players', fuzzy: true }))
  const matchesActive = Boolean(matchRoute({ to: '/matches', fuzzy: true }))
  const teamStatsActive = Boolean(matchRoute({ to: '/team-statistics' }))
  const coenDillenActive = Boolean(matchRoute({ to: '/coen-dillen-index' }))

  if (variant === 'header') {
    return (
      <>
        <Button
          variant={statsActive ? 'filled' : 'subtle'}
          renderRoot={(props) => (
            <Link {...props} to="/" onClick={onNavigate} />
          )}
        >
          Statistieken
        </Button>
        <Button
          variant={playersActive ? 'filled' : 'subtle'}
          renderRoot={(props) => (
            <Link {...props} to="/players" onClick={onNavigate} />
          )}
        >
          Spelers
        </Button>
        <Button
          variant={matchesActive ? 'filled' : 'subtle'}
          renderRoot={(props) => (
            <Link {...props} to="/matches" onClick={onNavigate} />
          )}
        >
          Wedstrijden
        </Button>
        <Button
          variant={teamStatsActive ? 'filled' : 'subtle'}
          renderRoot={(props) => (
            <Link {...props} to="/team-statistics" onClick={onNavigate} />
          )}
        >
          Team
        </Button>
        <Button
          variant={coenDillenActive ? 'filled' : 'subtle'}
          renderRoot={(props) => (
            <Link {...props} to="/coen-dillen-index" onClick={onNavigate} />
          )}
        >
          Coen Dillen-index
        </Button>
      </>
    )
  }

  return (
    <>
      <NavLink
        label="Statistieken"
        active={statsActive}
        renderRoot={(props) => <Link {...props} to="/" onClick={onNavigate} />}
      />
      <NavLink
        label="Spelers"
        active={playersActive}
        renderRoot={(props) => (
          <Link {...props} to="/players" onClick={onNavigate} />
        )}
      />
      <NavLink
        label="Wedstrijden"
        active={matchesActive}
        renderRoot={(props) => (
          <Link {...props} to="/matches" onClick={onNavigate} />
        )}
      />
      <NavLink
        label="Teamstatistieken"
        active={teamStatsActive}
        renderRoot={(props) => (
          <Link {...props} to="/team-statistics" onClick={onNavigate} />
        )}
      />
      <NavLink
        label="Coen Dillen-index"
        active={coenDillenActive}
        renderRoot={(props) => (
          <Link {...props} to="/coen-dillen-index" onClick={onNavigate} />
        )}
      />
    </>
  )
}
