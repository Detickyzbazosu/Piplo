import { Door, Coffee, Train, BookOpen, Key } from '@phosphor-icons/react'
export function Picture({ name }: { name: string }) {
  const Icon = (
    {
      door: Door,
      coffee: Coffee,
      train: Train,
      book: BookOpen,
      key: Key,
    } as Record<string, typeof Door>
  )[name]
  return (
    <div className="picture" role="img" aria-label={name}>
      {Icon ? <Icon weight="duotone" /> : name === 'apple' ? '🍎' : name}
    </div>
  )
}
