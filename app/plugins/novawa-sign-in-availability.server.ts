import { readNovawaSettings } from '~~/shared/accounts/novawa-sign-in'

export default defineNuxtPlugin(() => {
  const novawaSettings = readNovawaSettings(useRuntimeConfig().novawa)
  useState('novawa-sign-in-available', () => novawaSettings !== null)
})
