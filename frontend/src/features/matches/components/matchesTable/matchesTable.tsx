import { ActionIcon, Table } from '@mantine/core'
import { useNavigate } from '@tanstack/react-router'
import { ResultBadge } from '#/features/matches/components/resultBadge/resultBadge'
import {
  formatMatchDate,
  formatScore,
  getMatchResult,
} from '#/features/matches/matches'
import type { Game } from '#/features/teamStatistics/gamesQuery'
import classes from './matchesTable.module.css'

type MatchesTableProps = {
  games: Game[]
  onEdit: (game: Game) => void
}

export function MatchesTable({ games, onEdit }: MatchesTableProps) {
  const navigate = useNavigate()

  return (
    <Table.ScrollContainer className={classes.scrollContainer}>
      <Table className={classes.table}>
        <Table.Thead className={classes.head}>
          <Table.Tr>
            <Table.Th>Datum</Table.Th>
            <Table.Th>Wedstrijd</Table.Th>
            <Table.Th>Uitslag</Table.Th>
            <Table.Th>Competitie</Table.Th>
            <Table.Th>Resultaat</Table.Th>
            <Table.Th aria-label="Acties" />
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {games.map((game) => (
            <Table.Tr
              key={game.id}
              className={classes.row}
              onClick={() =>
                navigate({
                  to: '/matches/$matchId',
                  params: { matchId: String(game.id) },
                })
              }
            >
              <Table.Td className={classes.date}>
                {formatMatchDate(game.date)}
              </Table.Td>
              <Table.Td>
                {game.home} – {game.away}
              </Table.Td>
              <Table.Td className={classes.score}>{formatScore(game)}</Table.Td>
              <Table.Td>{game.competition ?? '–'}</Table.Td>
              <Table.Td>
                <ResultBadge result={getMatchResult(game)} />
              </Table.Td>
              <Table.Td className={classes.actions}>
                <ActionIcon
                  type="button"
                  className={classes.editButton}
                  aria-label={`Wedstrijdverslag van ${game.home} – ${game.away} aanpassen`}
                  title="Wedstrijdverslag aanpassen"
                  onClick={(event) => {
                    event.stopPropagation()
                    onEdit(game)
                  }}
                >
                  <svg
                    className={classes.editIcon}
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                  >
                    <path d="M12 20h9" />
                    <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z" />
                  </svg>
                </ActionIcon>
              </Table.Td>
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
    </Table.ScrollContainer>
  )
}
