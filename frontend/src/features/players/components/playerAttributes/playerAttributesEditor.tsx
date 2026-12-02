import {
  Alert,
  Button,
  Modal,
  NumberInput,
  SimpleGrid,
  TextInput,
  Title,
} from '@mantine/core'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import type { FormEvent } from 'react'
import type { Player } from '#/features/players/playersQuery'
import { updatePlayerAttributes } from '#/features/players/playerAttributesRequest'
import type { PlayerAttributesInput } from '#/features/players/playerAttributesRequest'
import {
  createPlayerAttributesDraft,
  editableRatingFields,
  toPlayerAttributesInput,
} from './playerAttributesForm'
import type { PlayerAttributesDraft } from './playerAttributesForm'
import classes from './playerAttributesEditor.module.css'

type PlayerAttributesEditorProps = {
  player: Player
  opened: boolean
  onClose: () => void
}

export function PlayerAttributesEditor({
  player,
  opened,
  onClose,
}: PlayerAttributesEditorProps) {
  const queryClient = useQueryClient()
  const [draft, setDraft] = useState<PlayerAttributesDraft>(() =>
    createPlayerAttributesDraft(player),
  )
  const [validationError, setValidationError] = useState<string | null>(null)
  const saveAttributes = useMutation({
    mutationFn: (attributes: PlayerAttributesInput) =>
      updatePlayerAttributes(player.id, attributes),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['players'] })
      onClose()
    },
  })

  function updateDraft(
    update: (current: PlayerAttributesDraft) => PlayerAttributesDraft,
  ) {
    setDraft(update)
    setValidationError(null)
    if (saveAttributes.isError) saveAttributes.reset()
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const attributes = toPlayerAttributesInput(draft)
    if (attributes === null) {
      setValidationError(
        'Controleer de ingevulde waarden en gebruik dd/mm/yyyy of dd-mm-yyyy voor de geboortedatum.',
      )
    } else {
      setValidationError(null)
      saveAttributes.mutate(attributes)
    }
  }

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={`Attributen aanpassen · ${player.firstName} ${player.lastName}`}
      classNames={{
        content: classes.modalContent,
        body: classes.modalBody,
      }}
      closeOnClickOutside={!saveAttributes.isPending}
      closeOnEscape={!saveAttributes.isPending}
      withCloseButton={!saveAttributes.isPending}
    >
      <form className={classes.form} onSubmit={submit}>
        <Title order={4}>Basisgegevens</Title>
        <SimpleGrid cols={{ base: 1, sm: 2 }}>
          <NumberInput
            label="Lengte (cm)"
            value={draft.heightCm}
            onChange={(value) =>
              updateDraft((current) => ({ ...current, heightCm: value }))
            }
            min={100}
            max={250}
            decimalScale={1}
            step={0.1}
          />
          <NumberInput
            label="Gewicht (kg)"
            value={draft.weightKg}
            onChange={(value) =>
              updateDraft((current) => ({ ...current, weightKg: value }))
            }
            min={20}
            max={300}
            decimalScale={1}
            step={0.1}
          />
          <TextInput
            label="Geboortedatum"
            description="Gebruik dd/mm/yyyy of dd-mm-yyyy. De leeftijd wordt automatisch berekend."
            placeholder="dd/mm/yyyy"
            maxLength={10}
            value={draft.dateOfBirth}
            onChange={(event) =>
              updateDraft((current) => ({
                ...current,
                dateOfBirth: event.currentTarget.value,
              }))
            }
          />
          <TextInput
            label="Relatiestatus"
            value={draft.relationshipStatus}
            onChange={(event) =>
              updateDraft((current) => ({
                ...current,
                relationshipStatus: event.currentTarget.value,
              }))
            }
            maxLength={50}
          />
        </SimpleGrid>
        <Title order={4}>Ratings (1–99)</Title>
        <SimpleGrid cols={{ base: 1, sm: 2 }}>
          {editableRatingFields.map((field) => (
            <NumberInput
              key={field.key}
              label={field.label}
              value={field.value(draft)}
              onChange={(value) =>
                updateDraft((current) => field.update(current, value))
              }
              min={1}
              max={99}
              allowDecimal={false}
            />
          ))}
        </SimpleGrid>
        {(validationError !== null || saveAttributes.isError) && (
          <Alert color="red" role="alert">
            {validationError ??
              saveAttributes.error?.message ??
              'Spelersattributen opslaan mislukt.'}
          </Alert>
        )}
        <div className={classes.actions}>
          <Button
            variant="default"
            onClick={onClose}
            disabled={saveAttributes.isPending}
          >
            Annuleren
          </Button>
          <Button type="submit" loading={saveAttributes.isPending}>
            Opslaan
          </Button>
        </div>
      </form>
    </Modal>
  )
}
