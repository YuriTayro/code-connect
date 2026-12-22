import { render } from '@testing-library/react'
import type { ReactElement } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router'

/** Renderiza a página em uma rota; as demais mostram para onde se navegou. */
export function renderRoute(path: string, page: ReactElement) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path={path} element={page} />
        {['/', '/login'].filter((other) => other !== path).map((other) => (
          <Route key={other} path={other} element={<p>rota {other}</p>} />
        ))}
      </Routes>
    </MemoryRouter>,
  )
}
