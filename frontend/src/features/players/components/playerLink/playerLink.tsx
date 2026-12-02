import type { ReactNode } from 'react'
import { Anchor, Group, Text } from '@mantine/core'
import { Link } from '@tanstack/react-router'
import classes from './playerLink.module.css'

type PlayerLinkProps = {
  playerId: number
  name: string
  shirtNumber: number | null
  children?: ReactNode
}

export function PlayerLink({
  playerId,
  name,
  shirtNumber,
  children,
}: PlayerLinkProps) {
  return (
    <Group gap="sm" wrap="nowrap">
      <Text className={classes.shirtNumber}>{shirtNumber ?? ''}</Text>
      <Anchor
        className={classes.name}
        renderRoot={(props) => (
          <Link
            {...props}
            to="/players/$playerId"
            params={{ playerId: String(playerId) }}
          />
        )}
      >
        {name}
      </Anchor>
      {children}
    </Group>
  )
}
