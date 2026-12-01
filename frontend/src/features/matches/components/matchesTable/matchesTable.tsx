import { Table } from '@mantine/core'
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
}

export function MatchesTable({ games }: MatchesTableProps) {
  const navigate = useNavigate()

  return (
    <Table.ScrollContainer minWidth={600}>
      <Table
        striped
        highlightOnHover
        withTableBorder
        stickyHeader
        className={classes.table}
      >
        <Table.Thead className={classes.head}>
          <Table.Tr>
            <Table.Th>Datum</Table.Th>
            <Table.Th>Wedstrijd</Table.Th>
            <Table.Th>Uitslag</Table.Th>
            <Table.Th>Competitie</Table.Th>
            <Table.Th>Resultaat</Table.Th>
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
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
    </Table.ScrollContainer>
  )
}
