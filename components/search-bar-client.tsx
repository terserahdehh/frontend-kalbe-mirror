"use client"

import { useRouter } from 'next/navigation'
import { SearchInput } from './search-input'

export default function SearchBarClient({ initialValue }: Readonly<{ initialValue?: string }>) {
  const router = useRouter()

  return (
    <SearchInput
      value={initialValue}
      onSearch={(q) => {
        router.push(`/search?query=${encodeURIComponent(q)}`)
      }}
    />
  )
}
