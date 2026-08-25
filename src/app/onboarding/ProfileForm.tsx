'use client'

import { useActionState } from 'react'

import {
  CATEGORY_OPTIONS,
  LEVEL_OPTIONS,
  LOCATION_OPTIONS,
} from '@/lib/profile-options'
import { STACK_OPTIONS } from '@/lib/stack'
import type { Database } from '@/types/database.types'

import { saveProfile, type ProfileFormState } from './actions'

type Profile = Database['public']['Tables']['developer_profiles']['Row']

const ETAT_INITIAL: ProfileFormState = { error: null, saved: false }

export function ProfileForm({ profile }: { profile: Profile | null }) {
  const [state, formAction, pending] = useActionState(saveProfile, ETAT_INITIAL)

  return (
    <form action={formAction} className="flex flex-col gap-8">
      <fieldset className="flex flex-col gap-3">
        <legend className="text-sm font-medium">Votre spécialité</legend>
        <div className="flex flex-wrap gap-2">
          {CATEGORY_OPTIONS.map((option) => (
            <label key={option.value} className="cursor-pointer">
              <input
                type="radio"
                name="category"
                value={option.value}
                defaultChecked={profile?.category === option.value}
                required
                className="peer sr-only"
              />
              <span className="block rounded-md border border-black/15 px-3 py-1.5 text-sm peer-checked:border-black peer-checked:bg-black peer-checked:text-white dark:border-white/20 dark:peer-checked:border-white dark:peer-checked:bg-white dark:peer-checked:text-black">
                {option.label}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-3">
        <legend className="text-sm font-medium">Votre niveau</legend>
        <div className="flex flex-wrap gap-2">
          {LEVEL_OPTIONS.map((option) => (
            <label key={option.value} className="cursor-pointer">
              <input
                type="radio"
                name="level"
                value={option.value}
                defaultChecked={profile?.level === option.value}
                required
                className="peer sr-only"
              />
              <span className="block rounded-md border border-black/15 px-3 py-1.5 text-sm peer-checked:border-black peer-checked:bg-black peer-checked:text-white dark:border-white/20 dark:peer-checked:border-white dark:peer-checked:bg-white dark:peer-checked:text-black">
                {option.label}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-3">
        <legend className="text-sm font-medium">Vos technologies</legend>
        <p className="text-xs text-black/55 dark:text-white/55">
          Ce choix pèse 40 points sur 100 dans le calcul de correspondance. Ne cochez que ce
          que vous voulez réellement pratiquer.
        </p>
        <div className="flex flex-wrap gap-2">
          {STACK_OPTIONS.map((tech) => (
            <label key={tech} className="cursor-pointer">
              <input
                type="checkbox"
                name="stack"
                value={tech}
                defaultChecked={profile?.stack?.includes(tech)}
                className="peer sr-only"
              />
              <span className="block rounded-full border border-black/15 px-3 py-1 text-sm peer-checked:border-black peer-checked:bg-black peer-checked:text-white dark:border-white/20 dark:peer-checked:border-white dark:peer-checked:bg-white dark:peer-checked:text-black">
                {tech}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-3">
        <legend className="text-sm font-medium">Où cherchez-vous ?</legend>
        <div className="flex flex-wrap gap-2">
          {LOCATION_OPTIONS.map((option) => (
            <label key={option.value} className="cursor-pointer">
              <input
                type="radio"
                name="location_pref"
                value={option.value}
                defaultChecked={profile?.location_pref === option.value}
                required
                className="peer sr-only"
              />
              <span className="block rounded-md border border-black/15 px-3 py-1.5 text-sm peer-checked:border-black peer-checked:bg-black peer-checked:text-white dark:border-white/20 dark:peer-checked:border-white dark:peer-checked:bg-white dark:peer-checked:text-black">
                {option.label}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="flex items-center gap-4">
        <button
          type="submit"
          disabled={pending}
          className="rounded-md bg-black px-5 py-2.5 text-sm font-medium text-white disabled:opacity-50 dark:bg-white dark:text-black"
        >
          {pending ? 'Enregistrement…' : 'Enregistrer mon profil'}
        </button>

        {/* Le message de succes n'apparait qu'apres confirmation par le serveur :
            afficher "enregistre" sur une requete en cours serait un mensonge que
            l'interface persisterait ensuite. */}
        {state.saved && (
          <p className="text-sm text-green-700 dark:text-green-400">Profil enregistré.</p>
        )}
        {state.error && (
          <p role="alert" className="text-sm text-red-700 dark:text-red-400">
            {state.error}
          </p>
        )}
      </div>
    </form>
  )
}
