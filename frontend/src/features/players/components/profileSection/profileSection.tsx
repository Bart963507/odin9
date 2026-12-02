import { Paper, Stack } from '@mantine/core'
import type { ReactNode } from 'react'
import classes from './profileSection.module.css'

type ProfileSectionProps = {
  title: string
  children: ReactNode
  headerAction?: ReactNode
}

export function ProfileSection({
  title,
  children,
  headerAction,
}: ProfileSectionProps) {
  return (
    <Paper withBorder className={classes.section}>
      <div className={classes.sectionHeader}>
        <span>{title}</span>
        {headerAction !== undefined && (
          <div className={classes.sectionHeaderAction}>{headerAction}</div>
        )}
      </div>
      <Stack gap="md" className={classes.sectionBody}>
        {children}
      </Stack>
    </Paper>
  )
}
