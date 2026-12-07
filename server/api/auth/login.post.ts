export default defineEventHandler(async (event) => {
  const { email, password } = await readBodyOr422(event, loginCredentialsSchema)
  const sessionUser = await authenticateLoginAttempt(event, email, password)
  await setUserSession(event, { user: sessionUser })
  return sessionUser
})
