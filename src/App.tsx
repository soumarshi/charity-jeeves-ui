// Charitable Impact — Charity Jeeves
// Redesigned to match my.charitableimpact.com aesthetic with MySQL / Redshift support
import { useState, useEffect, useRef } from 'react';
import { v4 as uuidv4 } from 'uuid';
import Plot from 'react-plotly.js';
import { motion, AnimatePresence } from 'framer-motion';
import ciLogo from './image.png';
import charityJeeves from './charity_jeeves.jpg';

/* ─── types ─────────────────────────────────────────────────────────── */

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp?: string;
}

interface ChartDataItem {
  [key: string]: string | number;
}

type DbType = 'mysql' | 'redshift';

/* ─── constants ─────────────────────────────────────────────────────── */

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

const WELCOME_MESSAGE: Message = {
  role: 'assistant',
  content:
    'Hi there! I\'m your Charitable Impact assistant. Ask me anything about the data — I\'ll try to get an answer for you. You can switch between our Transactional and CRA databases using the toggle above.',
  timestamp: new Date().toLocaleTimeString(),
};

/* ─── helpers ───────────────────────────────────────────────────────── */

const dbLabel = (db: DbType) => (db === 'redshift' ? 'CRA' : 'Transactional');

/* ─── DB toggle component ───────────────────────────────────────────── */

function DbToggle({ value, onChange }: { value: DbType; onChange: (v: DbType) => void }) {
  return (
    <div className="flex items-center bg-ci-green-50 rounded-full p-1 gap-1">
      {(['mysql', 'redshift'] as DbType[]).map((db) => (
        <button
          key={db}
          onClick={() => onChange(db)}
          className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all duration-200 ${
            value === db
              ? 'bg-ci-green text-white shadow-sm'
              : 'text-ci-green-600 hover:bg-ci-green-100'
          }`}
        >
          {dbLabel(db)}
        </button>
      ))}
    </div>
  );
}

/* ─── Main app ──────────────────────────────────────────────────────── */

export default function ChatApp() {
  const [messages, setMessages] = useState<Message[]>([WELCOME_MESSAGE]);
  const [input, setInput] = useState('');
  const [sessionId] = useState(() => localStorage.getItem('chat_session') || uuidv4());
  const [chartData, setChartData] = useState<ChartDataItem[]>([]);
  const [chartType, setChartType] = useState('bar');
  const [isTyping, setIsTyping] = useState(false);
  const [chartSuggestions, setChartSuggestions] = useState<string[]>([]);
  const [selectedChart, setSelectedChart] = useState<string | null>(null);
  const [chartMode, setChartMode] = useState<'2D' | '3D'>('2D');
  const [xAxis, setXAxis] = useState<string | null>(null);
  const [yAxis, setYAxis] = useState<string | null>(null);
  const [zAxis, setZAxis] = useState<string | null>(null);
  const [dbType, setDbType] = useState<DbType>('mysql');
  const [showPanel, setShowPanel] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    localStorage.setItem('chat_session', sessionId);
  }, [sessionId]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (!selectedChart && chartSuggestions.length > 0) {
      const first = chartSuggestions[0];
      setSelectedChart(first);
      setChartMode(first.includes('3D') ? '3D' : '2D');
    }
  }, [chartSuggestions, selectedChart]);

  /* ─── send message ──────────────────────────────────────────── */

  const sendMessage = async (): Promise<void> => {
    if (!input.trim()) return;
    const timestamp = new Date().toLocaleTimeString();
    const userMessage: Message = { role: 'user', content: input, timestamp };
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsTyping(true);

    try {
      const res = await fetch(`${API_URL}/ask`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: input, sessionId, dbType }),
      });
      const data = await res.json();
      const now = new Date().toLocaleTimeString();

      if (data.answer) {
        setMessages((prev) => [...prev, { role: 'assistant', content: data.answer, timestamp: now }]);
        if (Array.isArray(data.data) && data.data.length > 0) {
          const combined = data.data.flat();
          setChartData(combined || []);
          setChartSuggestions(data.chartSuggestions || []);
          setShowPanel(true);
          setMessages((prev) => [
            ...prev,
            { role: 'assistant', content: '📊 Data received — chart panel is open on the right.', timestamp: now },
          ]);
        }
      }
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: '⚠️ Error: ' + err.message, timestamp: new Date().toLocaleTimeString() },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  /* ─── charts ────────────────────────────────────────────────── */

  const renderPlotlyChart = () => {
    if (!chartData.length || !xAxis || !yAxis || (chartMode === '3D' && !zAxis)) return null;
    const layout: any = {
      title: { text: selectedChart || '', font: { family: 'Inter, sans-serif', size: 14, color: '#033E3C' } },
      paper_bgcolor: 'transparent',
      plot_bgcolor: 'transparent',
      font: { family: 'Inter, sans-serif', color: '#374151' },
      margin: { t: 40, r: 20, b: 40, l: 50 },
      colorway: ['#056B68', '#4CB5AB', '#F2C94C', '#F2994A', '#6B4FA0', '#033E3C'],
    };

    if (chartType === 'pie' && chartMode === '2D') {
      return (
        <Plot
          data={[{ type: 'pie', labels: chartData.map((d) => d[xAxis]), values: chartData.map((d) => d[yAxis]) }]}
          layout={layout}
          useResizeHandler
          style={{ width: '100%', height: '100%' }}
        />
      );
    }
    if (chartMode === '3D') {
      const z = chartData.map((d) => d[zAxis || '']);
      if (chartType === 'scatter3d') {
        return (
          <Plot
            data={[{ type: 'scatter3d', mode: 'markers', x: chartData.map((d) => d[xAxis]), y: chartData.map((d) => d[yAxis]), z, marker: { size: 5, color: '#056B68' } }]}
            layout={layout}
            useResizeHandler
            style={{ width: '100%', height: '100%' }}
          />
        );
      }
      if (chartType === 'mesh3d') {
        return (
          <Plot
            data={[{ type: 'mesh3d', x: chartData.map((d) => d[xAxis]), y: chartData.map((d) => d[yAxis]), z }]}
            layout={layout}
            useResizeHandler
            style={{ width: '100%', height: '100%' }}
          />
        );
      }
      if (chartType === 'surface') {
        return (
          <Plot
            data={[{ type: 'surface', z: chartData.map((d) => [d[zAxis || '']]) }]}
            layout={layout}
            useResizeHandler
            style={{ width: '100%', height: '100%' }}
          />
        );
      }
    }

    return (
      <Plot
        data={[{
          x: chartData.map((d) => d[xAxis]),
          y: chartData.map((d) => d[yAxis]),
          type: chartType as any,
          mode: 'lines+markers',
          marker: { color: '#056B68' },
          line: { color: '#4CB5AB' },
        }]}
        layout={layout}
        useResizeHandler
        style={{ width: '100%', height: '100%' }}
      />
    );
  };

  /* ─── data table ────────────────────────────────────────────── */

  const exportToCSV = () => {
    if (!chartData.length) return;
    const headers = Object.keys(chartData[0]);
    const rows = chartData.map((row) => headers.map((field) => JSON.stringify(row[field] ?? '')).join(','));
    const csvContent = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.setAttribute('download', 'export.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const renderDataTable = () => {
    if (!chartData.length) return null;
    return (
      <div className="mt-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-medium text-ci-gray-500 uppercase tracking-wide">
            Query results ({chartData.length} rows)
          </span>
          <button
            onClick={exportToCSV}
            className="text-xs px-3 py-1 rounded-full border border-ci-green-200 text-ci-green-600 hover:bg-ci-green-50 transition-colors"
          >
            Export CSV
          </button>
        </div>
        <div className="overflow-auto max-h-56 rounded-lg border border-ci-gray-200">
          <table className="min-w-full text-xs">
            <thead className="bg-ci-green-50 sticky top-0">
              <tr>
                {Object.keys(chartData[0]).map((key) => (
                  <th key={key} className="px-3 py-2 text-left font-semibold text-ci-green-700 whitespace-nowrap">
                    {key}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-ci-gray-100">
              {chartData.map((item, idx) => (
                <tr key={idx} className="hover:bg-ci-green-50/40 transition-colors">
                  {Object.keys(item).map((key) => (
                    <td key={key} className="px-3 py-1.5 whitespace-nowrap text-ci-gray-700">
                      {String(item[key])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const keys = chartData[0] ? Object.keys(chartData[0]) : [];

  /* ─── render ────────────────────────────────────────────────── */

  return (
    <div className="flex flex-col h-screen overflow-hidden">
      {/* ── Header / Nav ────────────────────────────────────────── */}
      <header className="flex items-center justify-between px-6 py-3 bg-white border-b border-ci-gray-200 shadow-ci z-20">
        <div className="flex items-center gap-3">
          <img src={ciLogo} alt="Charitable Impact" className="h-8 w-auto" />
          <span className="hidden sm:inline text-sm font-medium text-ci-gray-500 border-l border-ci-gray-200 pl-3">
            Charity Jeeves
          </span>
        </div>
        <div className="flex items-center gap-4">
          <DbToggle value={dbType} onChange={(v) => { setDbType(v); }} />
          <div className="hidden sm:flex items-center gap-1.5 text-xs text-ci-gray-400">
            <span className={`inline-block w-2 h-2 rounded-full ${dbType === 'mysql' ? 'bg-ci-green' : 'bg-ci-orange'}`} />
            Connected to <span className="font-medium text-ci-gray-600">{dbLabel(dbType)}</span>
          </div>
        </div>
      </header>

      {/* ── Body ────────────────────────────────────────────────── */}
      <div className="flex flex-1 overflow-hidden">
        {/* ── Chat pane ─────────────────────────────────────────── */}
        <div className={`flex flex-col ${showPanel ? 'w-full lg:w-3/5' : 'w-full'} transition-all duration-300`}>
          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-6 space-y-1">
            <AnimatePresence initial={false}>
              {messages.map((msg, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.25 }}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} mb-3`}
                >
                  {/* Assistant avatar */}
                  {msg.role === 'assistant' && (
                    <div className="flex-shrink-0 mr-2 mt-1">
                      <img src={charityJeeves} alt="Charity Jeeves" className="h-8 w-8 rounded-full object-cover shadow-sm" />
                    </div>
                  )}
                  <div className={`max-w-[80%] sm:max-w-[70%]`}>
                    <div
                      className={`px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                        msg.role === 'user'
                          ? 'bg-ci-green text-white rounded-2xl rounded-br-md shadow-sm'
                          : 'bg-white text-ci-gray-800 rounded-2xl rounded-bl-md border border-ci-gray-200 shadow-ci'
                      }`}
                    >
                      {msg.content}
                    </div>
                    <div className={`text-[10px] mt-1 ${msg.role === 'user' ? 'text-right' : 'text-left'} text-ci-gray-400`}>
                      {msg.timestamp}
                    </div>
                  </div>
                  {/* User avatar */}
                  {msg.role === 'user' && (
                    <div className="flex-shrink-0 ml-2 mt-1">
                      <div className="flex items-center justify-center h-8 w-8 rounded-full bg-ci-green-100 text-ci-green-700 text-xs font-bold">
                        You
                      </div>
                    </div>
                  )}
                </motion.div>
              ))}
            </AnimatePresence>

            {/* Typing indicator */}
            {isTyping && (
              <div className="flex items-center gap-2 mb-3">
                <img src={charityJeeves} alt="Charity Jeeves" className="h-8 w-8 rounded-full object-cover shadow-sm" />
                <div className="bg-white border border-ci-gray-200 rounded-2xl rounded-bl-md px-4 py-3 shadow-ci">
                  <div className="flex gap-1.5">
                    <span className="typing-dot" />
                    <span className="typing-dot" />
                    <span className="typing-dot" />
                  </div>
                </div>
              </div>
            )}
            <div ref={chatEndRef} />

            {/* Inline data table */}
            {renderDataTable()}
          </div>

          {/* ── Input bar ───────────────────────────────────────── */}
          <div className="border-t border-ci-gray-200 bg-white px-4 sm:px-8 py-4">
            <div className="flex items-center gap-3 max-w-4xl mx-auto">
              <input
                className="flex-1 rounded-full border border-ci-gray-300 bg-ci-gray-50 px-5 py-2.5 text-sm placeholder:text-ci-gray-400 focus:outline-none focus:ring-2 focus:ring-ci-green-300 focus:border-transparent transition-shadow"
                placeholder={`Ask a question about ${dbLabel(dbType)} data...`}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && sendMessage()}
              />
              <button
                onClick={sendMessage}
                disabled={!input.trim()}
                className="inline-flex items-center justify-center h-10 w-10 rounded-full bg-ci-green hover:bg-ci-green-dark disabled:opacity-40 disabled:cursor-not-allowed text-white transition-colors shadow-sm"
              >
                {/* Send arrow icon */}
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5">
                  <path d="M3.105 2.289a.75.75 0 00-.826.95l1.414 4.925A1.5 1.5 0 005.135 9.25h6.115a.75.75 0 010 1.5H5.135a1.5 1.5 0 00-1.442 1.086l-1.414 4.926a.75.75 0 00.826.95l14.095-5.637a.75.75 0 000-1.4L3.105 2.29z" />
                </svg>
              </button>
              {chartData.length > 0 && (
                <button
                  onClick={() => setShowPanel((p) => !p)}
                  className="hidden lg:inline-flex items-center gap-1 text-xs font-medium text-ci-green-600 border border-ci-green-200 rounded-full px-3 py-2 hover:bg-ci-green-50 transition-colors"
                >
                  {showPanel ? 'Hide' : 'Show'} Chart
                </button>
              )}
            </div>
          </div>
        </div>

        {/* ── Chart panel (right) ───────────────────────────────── */}
        <AnimatePresence>
          {showPanel && (
            <motion.div
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: '40%', opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="hidden lg:flex flex-col border-l border-ci-gray-200 bg-white overflow-hidden"
            >
              <div className="flex items-center justify-between px-5 py-3 border-b border-ci-gray-200">
                <h3 className="text-sm font-semibold text-ci-green-dark">Visualization</h3>
                <button
                  onClick={() => setShowPanel(false)}
                  className="text-ci-gray-400 hover:text-ci-gray-600 transition-colors"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5">
                    <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
                  </svg>
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
                {keys.length >= 2 && (
                  <>
                    {/* Chart mode & type */}
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label text="Mode" />
                        <Select value={chartMode} onChange={(v) => setChartMode(v as '2D' | '3D')} options={['2D', '3D']} />
                      </div>
                      <div>
                        <Label text="Type" />
                        {chartMode === '2D' ? (
                          <Select value={chartType} onChange={setChartType} options={['bar', 'scatter', 'pie']} labels={['Bar', 'Line', 'Pie']} />
                        ) : (
                          <Select value={chartType} onChange={setChartType} options={['scatter3d', 'surface', 'mesh3d']} labels={['3D Scatter', '3D Surface', '3D Mesh']} />
                        )}
                      </div>
                    </div>

                    {/* Axis selectors */}
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label text="X Axis" />
                        <Select value={xAxis || ''} onChange={setXAxis} options={['', ...keys]} labels={['Select…', ...keys]} />
                      </div>
                      <div>
                        <Label text="Y Axis" />
                        <Select value={yAxis || ''} onChange={setYAxis} options={['', ...keys]} labels={['Select…', ...keys]} />
                      </div>
                    </div>
                    {chartMode === '3D' && keys.length >= 3 && (
                      <div>
                        <Label text="Z Axis" />
                        <Select value={zAxis || ''} onChange={setZAxis} options={['', ...keys]} labels={['Select…', ...keys]} />
                      </div>
                    )}

                    {/* Chart render area */}
                    <div className="border border-ci-gray-200 rounded-xl bg-ci-gray-50 p-2 min-h-[300px] flex items-center justify-center">
                      {xAxis && yAxis ? renderPlotlyChart() : (
                        <span className="text-ci-gray-400 text-sm">Select axes to generate chart</span>
                      )}
                    </div>
                  </>
                )}
                {keys.length < 2 && (
                  <div className="flex items-center justify-center h-full text-ci-gray-400 text-sm">
                    Ask a question to get data for visualization
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

/* ─── tiny reusable sub-components ──────────────────────────────────── */

function Label({ text }: { text: string }) {
  return <label className="block text-[11px] font-medium text-ci-gray-500 mb-1 uppercase tracking-wider">{text}</label>;
}

function Select({
  value,
  onChange,
  options,
  labels,
}: {
  value: string;
  onChange: (v: string) => void;
  options: string[];
  labels?: string[];
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full rounded-lg border border-ci-gray-300 bg-white px-3 py-1.5 text-sm text-ci-gray-700 focus:outline-none focus:ring-2 focus:ring-ci-green-300 focus:border-transparent transition-shadow"
    >
      {options.map((opt, i) => (
        <option key={opt} value={opt}>
          {labels ? labels[i] : opt}
        </option>
      ))}
    </select>
  );
}
