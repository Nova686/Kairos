export const describePurchaseCancellation = (purchaseStockItemCount: number): string => {
  const deletedContent = purchaseStockItemCount > 1
    ? `Cet achat et ses ${purchaseStockItemCount} exemplaires seront supprimés`
    : 'Cet achat et son exemplaire seront supprimés'
  return `${deletedContent}, ainsi que les dettes non soldées liées à cet achat ou à ses exemplaires. L’annulation est refusée si un exemplaire est vendu ou si une dette liée est soldée.`
}

export const describeSaleCancellation = (soldStockItemCount: number): string => {
  const restoredContent = soldStockItemCount > 1
    ? `Ses ${soldStockItemCount} exemplaires repasseront en stock`
    : 'Son exemplaire repassera en stock'
  return `Cette vente sera supprimée. ${restoredContent} et les dettes non soldées liées à cette vente seront supprimées. L’annulation est refusée si une dette liée est soldée.`
}
