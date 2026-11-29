const modules = import.meta.glob('../assets/cards/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>

function find(key: string): string {
  const hit = Object.keys(modules).find((k) => k.endsWith(`/${key}.webp`))
  return hit ? modules[hit] : ''
}

export const ingImage = (name: string) => find(`ing-${name}`)
export const ingCardImage = (name: string) => find(`ingcard-${name}`)
export const dishImage = (id: string) => find(`dish-${id}`)
export const itemImage = (id: string) => find(`item-${id}`)
export const avatarImage = (id: string) => find(`avatar-${id}`) || find(`item-${id}`)
