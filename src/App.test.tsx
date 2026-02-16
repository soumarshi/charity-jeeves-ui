import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import ChatApp from './App';
import { vi, describe, it, expect, beforeEach } from 'vitest';

const mockFetchResponse = (payload: unknown) => {
  const fetchMock = vi.fn().mockResolvedValue({
    json: () => Promise.resolve(payload),
  } as Response);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (global.fetch as any) = fetchMock;
  return fetchMock;
};

describe('ChatApp', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('renders header and input controls', () => {
    render(<ChatApp />);

    expect(screen.getByText('Charitable Impact DB Chat Assistant')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Ask a question...')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /send/i })).toBeInTheDocument();
  });

  it('does not send when the input is empty', () => {
    const fetchMock = mockFetchResponse({});
    render(<ChatApp />);

    fireEvent.click(screen.getByRole('button', { name: /send/i }));

    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.queryByText(/Assistant is typing/i)).not.toBeInTheDocument();
  });

  it('sends a question and renders the assistant reply', async () => {
    const fetchMock = mockFetchResponse({ answer: 'Hello there!', data: [], chartSuggestions: [] });
    render(<ChatApp />);

    fireEvent.change(screen.getByPlaceholderText('Ask a question...'), { target: { value: 'Hi bot' } });
    fireEvent.click(screen.getByRole('button', { name: /send/i }));

    expect(await screen.findByText('Hi bot')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText('Hello there!')).toBeInTheDocument());

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, requestInit] = fetchMock.mock.calls[0] ?? [];
    const parsedBody = JSON.parse((requestInit as RequestInit).body as string);
    expect(parsedBody.question).toBe('Hi bot');
    expect(parsedBody.sessionId).toBeTruthy();
  });

  it('shows returned data, chart controls, and renders a chart after axis selection', async () => {
    const fetchMock = mockFetchResponse({
      answer: 'Here is what I found',
      data: [[{ city: 'Paris', donations: 10, volunteers: 5 }]],
      chartSuggestions: ['Bar Chart'],
    });
    render(<ChatApp />);

    fireEvent.change(screen.getByPlaceholderText('Ask a question...'), { target: { value: 'Show donations' } });
    fireEvent.click(screen.getByRole('button', { name: /send/i }));

    await screen.findByText('📊 Data received. Please choose a chart.');
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));

    const table = await screen.findByRole('table');
    expect(within(table).getByText('city')).toBeInTheDocument();
    expect(within(table).getByText('donations')).toBeInTheDocument();
    expect(within(table).getByText('volunteers')).toBeInTheDocument();

    expect(screen.getByText('Chart Mode')).toBeInTheDocument();
    expect(screen.getByText('Chart Type')).toBeInTheDocument();
    expect(screen.getByText('X Axis')).toBeInTheDocument();
    const xAxisSelect = screen.getByText('X Axis').nextElementSibling as HTMLSelectElement;
    const yAxisSelect = screen.getByText('Y Axis').nextElementSibling as HTMLSelectElement;

    fireEvent.change(xAxisSelect, { target: { value: 'city' } });
    fireEvent.change(yAxisSelect, { target: { value: 'donations' } });

    expect(screen.getByTestId('plotly-chart')).toBeInTheDocument();
  });
});
