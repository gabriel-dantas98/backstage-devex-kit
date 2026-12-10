import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ThemeIndexRedirect } from './index-redirect';

describe('ThemeIndexRedirect', () => {
  it('sends / to the theme customizer', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path="/" element={<ThemeIndexRedirect />} />
          <Route path="/theme-customizer" element={<div>theme page</div>} />
        </Routes>
      </MemoryRouter>,
    );
    expect(screen.getByText('theme page')).toBeInTheDocument();
  });

  it('leaves other paths alone', () => {
    render(
      <MemoryRouter initialEntries={['/ui-kit/pipelines']}>
        <ThemeIndexRedirect />
        <div>pipelines</div>
      </MemoryRouter>,
    );
    expect(screen.getByText('pipelines')).toBeInTheDocument();
    expect(screen.queryByText('theme page')).toBeNull();
  });
});
