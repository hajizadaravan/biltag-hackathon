'use client'

import { api } from '../../client/api'
import { Workspace } from '../../features/Workspace'

export default function Page() {
  return <Workspace api={api} />
}
