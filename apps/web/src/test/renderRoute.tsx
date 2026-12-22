import { render } from '@testing-library/react'
import type { ReactElement } from 'react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'

/** Renderiza a página em uma rota; as demais mostram para onde se navegou. */
export function renderRoute(path: string, page: ReactElement, entry = path) {
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <Routes>
        <Route path={path} element={page} />
        {['/', '/login'].filter((other) => other !== path).map((other) => (
          <Route key={other} path={other} element={<p>rota {other}</p>} />
        ))}
        <Route path="*" element={<CurrentPath />} />
      </Routes>
    </MemoryRouter>,
  )
}

function CurrentPath() {
  return <p>rota {useLocation().pathname}</p>
}
