import { useCallback, useEffect, useState } from 'react';
import './App.css';
import { supabase, type Quote } from './lib/supabase';
import { exportQuoteToPdf } from './lib/pdf';

export default function App() {
  const [business, setBusiness] = useState('Your Studio');
  const [client, setClient] = useState('Acme Ltd');
  const [project, setProject] = useState('Website redesign');
  const [description, setDescription] = useState('');
  const [hours, setHours] = useState(20);
  const [rate, setRate] = useState(45);
  const [expenses, setExpenses] = useState(100);
  const [buffer, setBuffer] = useState(10);
  const [margin, setMargin] = useState(20);
  const [tax, setTax] = useState(0);

  const [savedQuotes, setSavedQuotes] = useState<Quote[]>([]);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activeQuoteId, setActiveQuoteId] = useState<string | null>(null);

  const money = (n: number) =>
    new Intl.NumberFormat('en-IE', {
      style: 'currency',
      currency: 'EUR',
    }).format(Number.isFinite(n) ? n : 0);

  const labor = Math.max(0, hours) * Math.max(0, rate);
  const safeExpenses = Math.max(0, expenses);
  const cost = labor + safeExpenses;
  const bufferedCost = cost * (1 + Math.max(0, buffer) / 100);
  const safeMargin = Math.min(99, Math.max(0, margin));
  const subtotal = bufferedCost / (1 - safeMargin / 100);
  const taxAmount = (subtotal * Math.min(100, Math.max(0, tax))) / 100;
  const total = subtotal + taxAmount;

  const fetchQuotes = useCallback(async () => {
    const { data, error } = await supabase
      .from('quotes')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      setLoadError(error.message);
      return;
    }
    setSavedQuotes(data as Quote[]);
    setLoadError(null);
  }, []);

  useEffect(() => {
    void fetchQuotes();
  }, [fetchQuotes]);

  const handleSave = async () => {
    setSaving(true);
    setSaveError(null);

    const payload = {
      business: business.trim(),
      client: client.trim(),
      project: project.trim(),
      description: description.trim(),
      hours,
      rate,
      expenses,
      buffer,
      margin,
      tax,
      labor,
      subtotal,
      tax_amount: taxAmount,
      total,
    };

    const { data, error } = await supabase
      .from('quotes')
      .insert(payload)
      .select()
      .single();

    setSaving(false);

    if (error) {
      setSaveError(error.message);
      return;
    }

    setActiveQuoteId(data.id);
    await fetchQuotes();
  };

  const handleNewQuote = () => {
    setActiveQuoteId(null);
    setBusiness('');
    setClient('');
    setProject('');
    setDescription('');
    setHours(0);
    setRate(0);
    setExpenses(0);
    setBuffer(0);
    setMargin(0);
    setTax(0);
  };

  const handleLoadQuote = (q: Quote) => {
    setActiveQuoteId(q.id);
    setBusiness(q.business);
    setClient(q.client);
    setProject(q.project);
    setDescription(q.description);
    setHours(q.hours);
    setRate(q.rate);
    setExpenses(q.expenses);
    setBuffer(q.buffer);
    setMargin(q.margin);
    setTax(q.tax);
  };

  const handleDeleteQuote = async (id: string) => {
    const { error } = await supabase.from('quotes').delete().eq('id', id);
    if (error) {
      setLoadError(error.message);
      return;
    }
    if (activeQuoteId === id) {
      handleNewQuote();
    }
    await fetchQuotes();
  };

  return (
    <main className="app">
      <header className="hero">
        <div className="brand-mark" aria-hidden="true">
          Q
        </div>
        <p className="eyebrow">SIMPLE PRICING FOR SMALL BUSINESS</p>
        <h1>QuoteWise</h1>
        <p className="hero-copy">
          Create a clear, professional project quotation in minutes.
        </p>
      </header>

      <div className="actions-bar">
        <button className="action-btn primary" onClick={handleNewQuote}>
          + New quote
        </button>
        <button
          className="action-btn"
          onClick={handleSave}
          disabled={saving}
        >
          {saving ? 'Saving…' : 'Save quote'}
        </button>
        <button
          className="action-btn"
          onClick={() =>
            exportQuoteToPdf({
              business,
              client,
              project,
              description,
              hours,
              rate,
              expenses,
              buffer,
              margin,
              tax,
              labor,
              subtotal,
              taxAmount,
              total,
            })
          }
        >
          Export to PDF
        </button>
      </div>
      {saveError && <p className="inline-error">Could not save: {saveError}</p>}

      <section className="layout">
        <div className="panel form-panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">QUOTE BUILDER</p>
              <h2>Build your quote</h2>
            </div>
            <span className="step">01 / DETAILS</span>
          </div>

          <label>
            Business name
            <input
              value={business}
              onChange={(e) => setBusiness(e.target.value)}
              placeholder="Your business"
            />
          </label>

          <label>
            Client name
            <input
              value={client}
              onChange={(e) => setClient(e.target.value)}
              placeholder="Client or company"
            />
          </label>

          <label>
            Project
            <input
              value={project}
              onChange={(e) => setProject(e.target.value)}
              placeholder="Project name"
            />
          </label>

          <label>
            Description (optional)
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Briefly describe the project scope or notes for the client"
              rows={3}
            />
          </label>

          <div className="fields">
            <label>
              Estimated hours
              <input
                type="number"
                min="0"
                value={hours}
                onChange={(e) => setHours(Math.max(0, Number(e.target.value)))}
              />
            </label>
            <label>
              Hourly rate (€)
              <input
                type="number"
                min="0"
                value={rate}
                onChange={(e) => setRate(Math.max(0, Number(e.target.value)))}
              />
            </label>
          </div>

          <label>
            Extra expenses (€)
            <input
              type="number"
              min="0"
              value={expenses}
              onChange={(e) => setExpenses(Math.max(0, Number(e.target.value)))}
            />
          </label>

          <div className="fields">
            <label>
              Contingency (%)
              <input
                type="number"
                min="0"
                max="100"
                value={buffer}
                onChange={(e) =>
                  setBuffer(Math.min(100, Math.max(0, Number(e.target.value))))
                }
              />
            </label>
            <label>
              Target margin (%)
              <input
                type="number"
                min="0"
                max="99"
                value={margin}
                onChange={(e) =>
                  setMargin(Math.min(99, Math.max(0, Number(e.target.value))))
                }
              />
            </label>
          </div>

          <label>
            Estimated tax rate (%)
            <input
              type="number"
              min="0"
              max="100"
              value={tax}
              onChange={(e) =>
                setTax(Math.min(100, Math.max(0, Number(e.target.value))))
              }
            />
          </label>

          <button className="print-button" onClick={() => window.print()}>
            <span>Print / Save as PDF</span>
            <span aria-hidden="true">↗</span>
          </button>
          <p className="note">
            <span className="privacy-dot" /> Quotes are saved to your database
            for future reference. Use the print dialog to save as a PDF.
          </p>
        </div>

        <div className="right-column">
          <div className="panel quote-panel">
            <div className="quote-top">
              <div>
                <p className="eyebrow">QUOTATION PREVIEW</p>
                <h2>{business.trim() || 'Your Business'}</h2>
              </div>
              <div className="quote-icon" aria-hidden="true">
                ↗
              </div>
            </div>

            <div className="quote-meta">
              <div>
                <span>PREPARED FOR</span>
                <strong>{client.trim() || 'Client'}</strong>
              </div>
              <div>
                <span>DATE</span>
                <strong>
                  {new Date().toLocaleDateString('en-IE', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  })}
                </strong>
              </div>
            </div>

            <div className="project-block">
              <p className="eyebrow">PROJECT</p>
              <h3>{project.trim() || 'Untitled project'}</h3>
              {description.trim() && (
                <p
                  style={{
                    whiteSpace: 'pre-wrap',
                    color: '#59677a',
                    fontSize: 12,
                    margin: '7px 0 0',
                  }}
                >
                  {description.trim()}
                </p>
              )}
              <p>Estimated project costs and quotation summary</p>
            </div>

            <div className="line">
              <span>
                Labor{' '}
                <small>
                  {hours} hrs × {money(rate)}
                </small>
              </span>
              <strong>{money(labor)}</strong>
            </div>
            <div className="line">
              <span>Extra expenses</span>
              <strong>{money(safeExpenses)}</strong>
            </div>
            <div className="line">
              <span>
                Contingency <small>{buffer}% buffer</small>
              </span>
              <strong>{money(bufferedCost - cost)}</strong>
            </div>
            <div className="line subtotal">
              <span>Price before tax</span>
              <strong>{money(subtotal)}</strong>
            </div>
            <div className="line">
              <span>
                Estimated tax <small>{tax}%</small>
              </span>
              <strong>{money(taxAmount)}</strong>
            </div>

            <div className="total">
              <span>Estimated total</span>
              <strong>{money(total)}</strong>
            </div>

            <p className="disclaimer">
              Estimate only. Confirm project scope, exclusions, payment terms,
              and applicable tax treatment before sending to your client.
            </p>
            <div className="quote-footer">
              <span>CREATED WITH QUOTEWISE</span>
              <span>THANK YOU FOR YOUR BUSINESS</span>
            </div>
          </div>

          <div className="panel saved-panel">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">SAVED QUOTES</p>
                <h2>Your quote history</h2>
              </div>
              <span className="step">{savedQuotes.length} TOTAL</span>
            </div>

            {loadError && (
              <p className="inline-error">
                Could not load saved quotes: {loadError}
              </p>
            )}

            {savedQuotes.length === 0 && !loadError ? (
              <p className="empty-state">
                No saved quotes yet. Fill in the form and click "Save quote" to
                store it here.
              </p>
            ) : (
              <ul className="quote-list">
                {savedQuotes.map((q) => (
                  <li
                    key={q.id}
                    className={`quote-item ${
                      activeQuoteId === q.id ? 'active' : ''
                    }`}
                  >
                    <button
                      className="quote-item-main"
                      onClick={() => handleLoadQuote(q)}
                    >
                      <span className="quote-item-project">
                        {q.project || 'Untitled project'}
                      </span>
                      <span className="quote-item-client">
                        {q.client || 'No client'} ·{' '}
                        {new Date(q.created_at).toLocaleDateString('en-IE', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </span>
                      <span className="quote-item-total">
                        {money(q.total)}
                      </span>
                    </button>
                    <button
                      className="quote-item-delete"
                      onClick={() => handleDeleteQuote(q.id)}
                      aria-label="Delete quote"
                    >
                      ✕
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      <footer>
        QuoteWise <span>·</span> Simple tools for independent businesses
      </footer>
    </main>
  );
}
