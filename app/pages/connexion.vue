<template>
  <v-card class="kairos-auth__card">
    <h1 class="kairos-panel__title">
      Connexion
    </h1>
    <div>
      <v-alert
        v-if="novawaFailureMessage"
        type="warning"
        class="mb-4"
      >
        {{ novawaFailureMessage }}
      </v-alert>
      <v-form @submit.prevent="submitLogin">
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
          Se connecter
        </v-btn>
      </v-form>
      <v-btn
        v-if="isNovawaSignInAvailable"
        :href="novawaSignInHref"
        variant="outlined"
        prepend-icon="mdi-account-key"
        class="mt-4"
        block
      >
        Se connecter avec Novawa
      </v-btn>
    </div>
    <nav
      class="kairos-auth__legal-links"
      aria-label="Informations légales"
    >
      <NuxtLink
        to="/conditions-utilisation"
        class="kairos-auth__legal-link"
      >
        Conditions d’utilisation
      </NuxtLink>
      <NuxtLink
        to="/confidentialite"
        class="kairos-auth__legal-link"
      >
        Politique de confidentialité
      </NuxtLink>
    </nav>
  </v-card>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'centered' })

const { email, password, errorMessage, isSubmitting, submitLogin } = useLoginForm()
const { isNovawaSignInAvailable, novawaSignInHref, novawaFailureMessage } = useNovawaSignInEntry()
</script>
