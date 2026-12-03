<template>
  <v-card
    v-if="isNovawaSignInAvailable"
    class="kairos-panel"
  >
    <h2 class="kairos-panel__title">
      Compte Novawa
    </h2>
    <v-alert
      v-if="linkFailureMessage"
      type="warning"
      class="mb-4"
    >
      {{ linkFailureMessage }}
    </v-alert>
    <template v-if="linkedAt">
      <p class="mb-4">
        Votre compte Kairos est lié à votre compte Novawa depuis le {{ formatLinkDate(linkedAt) }}.
      </p>
      <v-btn
        variant="outlined"
        color="error"
        prepend-icon="mdi-link-off"
        :loading="isUnlinking"
        @click="unlinkNovawaAccount"
      >
        Délier mon compte Novawa
      </v-btn>
    </template>
    <template v-else>
      <p class="mb-4">
        Liez votre compte Novawa pour vous connecter à Kairos sans mot de passe.
      </p>
      <v-btn
        :href="linkNovawaHref"
        color="primary"
        prepend-icon="mdi-link-variant"
      >
        Lier mon compte Novawa
      </v-btn>
    </template>
    <v-alert
      v-if="unlinkErrorMessage"
      type="error"
      class="mt-4"
    >
      {{ unlinkErrorMessage }}
    </v-alert>
  </v-card>
</template>

<script setup lang="ts">
const {
  isNovawaSignInAvailable,
  linkedAt,
  linkNovawaHref,
  linkFailureMessage,
  isUnlinking,
  unlinkErrorMessage,
  unlinkNovawaAccount,
} = useNovawaAccountLink()

const formatLinkDate = (isoDate: string): string =>
  new Date(isoDate).toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris' })
</script>
