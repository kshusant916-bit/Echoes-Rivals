export async function loadRapier() {
  return (await import('@dimforge/rapier3d-compat')).default
}
