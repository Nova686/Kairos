export const useNovawaSignInAvailability = () => {
  const isNovawaSignInAvailable = useState('novawa-sign-in-available', () => false)

  return { isNovawaSignInAvailable }
}
