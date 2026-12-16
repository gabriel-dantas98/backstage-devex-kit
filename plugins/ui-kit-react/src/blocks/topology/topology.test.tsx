import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  Topology,
  serviceGraph,
  deploymentGraph,
  layoutGraph,
} from './topology';

describe('layoutGraph', () => {
  it.each([false, true])(
    'keeps each edge directed forward and siblings separate (vertical=%s)',
    vertical => {
      const graph = {
        ...deploymentGraph,
        nodes: [...deploymentGraph.nodes].reverse(),
        edges: [...deploymentGraph.edges, { from: 'source', to: 'prod' }],
      };
      const { nodes, paths } = layoutGraph(graph, vertical);
      const depth = vertical ? 'y' : 'x';
      const breadth = vertical ? 'x' : 'y';
      const position = (id: string) => nodes.find(n => n.node.id === id)!;
      for (const { from, to } of paths) {
        expect(position(from)[depth]).toBeLessThan(position(to)[depth]);
      }
      expect(position('unit')[depth]).toEqual(position('image')[depth]);
      expect(position('unit')[breadth]).toBeGreaterThan(
        position('image')[breadth],
      );
      expect(paths[paths.length - 1].d).toContain(' L');
    },
  );

  it('rejects duplicate nodes and invalid references', () => {
    expect(() =>
      layoutGraph({
        ...serviceGraph,
        nodes: [...serviceGraph.nodes, serviceGraph.nodes[0]],
      }),
    ).toThrow(/unique ID/);
    expect(() =>
      layoutGraph({
        ...serviceGraph,
        edges: [{ from: 'gateway', to: 'missing' }],
      }),
    ).toThrow(/unknown node/);
  });
});

describe('Topology', () => {
  it('selects nodes, describes outgoing connections and opens the selected logs', async () => {
    const user = userEvent.setup();
    const onInspect = jest.fn();
    render(<Topology graph={serviceGraph} onInspect={onInspect} />);
    expect(
      screen.getByRole('button', { name: /payments-api/, pressed: true }),
    ).toBeVisible();
    expect(
      screen.getByText('Connects to ledger-db, payment-events'),
    ).toBeVisible();
    await user.click(screen.getByRole('button', { name: /payment-events/ }));
    expect(screen.getByText(/Consumer lag/)).toBeVisible();
    expect(screen.getByText('Connects to settlement')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'View logs' }));
    expect(onInspect).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'events' }),
    );
  });

  it('fits to the container and resets selection when switching graphs', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Topology graph={serviceGraph} />);
    await user.click(screen.getByRole('button', { name: 'Zoom in' }));
    expect(screen.getByText('125%')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Fit graph' }));
    expect(screen.getByText('100%')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Zoom out' }));
    expect(screen.getByRole('button', { name: 'Zoom out' })).toBeDisabled();
    rerender(<Topology graph={deploymentGraph} />);
    expect(
      screen.getByRole('button', { name: /Canary/, pressed: true }),
    ).toBeVisible();
    expect(screen.getByText('100%')).toBeVisible();
    expect(
      screen.queryByRole('button', { name: 'View logs' }),
    ).not.toBeInTheDocument();
  });

  it('recovers from an empty or cyclic graph', () => {
    const { rerender } = render(
      <Topology graph={{ ...serviceGraph, nodes: [], edges: [] }} />,
    );
    expect(screen.getByRole('status')).toHaveTextContent('No nodes');
    rerender(
      <Topology
        graph={{
          ...serviceGraph,
          edges: [...serviceGraph.edges, { from: 'worker', to: 'gateway' }],
        }}
      />,
    );
    expect(screen.getByRole('status')).toHaveTextContent('without cycles');
    rerender(<Topology graph={serviceGraph} />);
    expect(
      screen.getByRole('region', { name: serviceGraph.title }),
    ).toBeVisible();
  });
});
