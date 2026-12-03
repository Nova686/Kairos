<template>
  <v-card class="kairos-auth__card">
    <h1 class="kairos-panel__title">
      Lier ton compte Novawa
    </h1>
    <div v-if="hasPendingLink">
      <p class="mb-4">
        <template v-if="novawaDisplayName">
          Bonjour {{ novawaDisplayName }}.
        </template>
        Ton compte Novawa n’est encore lié à aucun compte Kairos. Connecte-toi une fois avec ton email et ton mot de passe Kairos pour les lier.
      </p>
      <v-form @submit.prevent="submitNovawaLink">
        <v-text-field
          v-model="email"
          name="email"
          label="Email"
          type="email"
          autocomplete="email"
          required
        />
        <v-text-field
          v-model="password"
          name="password"
          label="Mot de passe"
          type="password"
          autocomplete="current-password"
          required
        />
        <v-alert
          v-if="errorMessage"
          type="error"
          class="mb-4"
        >
          {{ errorMessage }}
        </v-alert>
        <v-btn
          type="submit"
          color="primary"
          block
          :loading="isSubmitting"
        >
          Lier et se connecter
        </v-btn>
      </v-form>
    </div>
    <div v-else>
      <p class="mb-4">
        Aucune liaison Novawa n’est en cours, ou elle a expiré.
      </p>
      <v-btn
        to="/connexion"
        color="primary"
        block
      >
        Retour à la connexion
      </v-btn>
    </div>
  </v-card>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'centered' })

const { email, password, errorMessage, isSubmitting, hasPendingLink, novawaDisplayName, submitNovawaLink }
  = await useNovawaLinkForm()
</script>
