import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import './App.css';
import { supabase, uploadLogo, getBusinessId, type Quote, type LogoTemplate } from './lib/supabase';
import { exportQuoteToPdf } from './lib/pdf';

type TierId = 'free' | 'pro' | 'business';

type Tier = {
  id: TierId;
  name: string;
  price: string;
  tagline: string;
  features: string[];
  current: boolean;
  locked: boolean;
};

export default function App() {
  const businessId = useMemo(() => getBusinessId(), []);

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

  const [expiryDate, setExpiryDate] = useState('');
  const [scopeExclusions, setScopeExclusions] = useState('');
  const [paymentTerms, setPaymentTerms] = useState('50% deposit on acceptance, 50% on completion');

  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [logoUploading, setLogoUploading] = useState(false);
  const [logoError, setLogoError] = useState<string | null>(null);

  const [logoTemplates, setLogoTemplates] = useState<LogoTemplate[]>([]);
  const [templateName, setTemplateName] = useState('');
  const [showSaveTemplate, setShowSaveTemplate] = useState(false);
  const [savingTemplate, setSavingTemplate] = useState(false);

  const [savedQuotes, setSavedQuotes] = useState<Quote[]>([]);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activeQuoteId, setActiveQuoteId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [showPricing, setShowPricing] = useState(false);

  const tiers: Tier[] = [
    {
      id: 'free',
      name: 'Free calculator',
      price: '€0',
      tagline: 'Unlimited basic estimates, calculated in the browser.',
      features: ['Unlimited estimates', 'Instant cost calculation', 'Print / save as PDF', 'Save quotes to your account'],
      current: true,
      locked: false,
    },
    {
      id: 'pro',
      name: 'Pro quote pack',
      price: '€9 – €19',
      tagline: 'Branded PDF exports, reusable templates, payment terms, and a client-ready proposal.',
      features: ['Everything in Free', 'Branded PDF exports with your logo', 'Reusable logo & quote templates', 'Payment terms & client-ready proposal'],
      current: false,
      locked: true,
    },
    {
      id: 'business',
      name: 'Business template bundle',
      price: '€19 – €29',
      tagline: 'Quote templates, project cost tracker, and pricing spreadsheet.',
      features: ['Everything in Pro', 'Pre-built quote templates', 'Project cost tracker', 'Pricing spreadsheet export'],
      current: false,
      locked: true,
    },
  ];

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
      .eq('business_id', businessId)
      .order('created_at', { ascending: false });

    if (error) {
      setLoadError(error.message);
      return;
    }
    setSavedQuotes(data as Quote[]);
    setLoadError(null);
  }, [businessId]);

  const fetchLogoTemplates = useCallback(async () => {
    const { data, error } = await supabase
      .from('logo_templates')
      .select('*')
      .eq('business_id', businessId)
      .order('created_at', { ascending: false });

    if (error) return;
    setLogoTemplates(data as LogoTemplate[]);
  }, [businessId]);

  useEffect(() => {
    void fetchQuotes();
    void fetchLogoTemplates();
  }, [fetchQuotes, fetchLogoTemplates]);

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoUploading(true);
    setLogoError(null);
    const { url, error } = await uploadLogo(file, businessId);
    setLogoUploading(false);
    if (error) {
      setLogoError(error);
      return;
    }
    setLogoUrl(url);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleRemoveLogo = () => {
    setLogoUrl(null);
    setLogoError(null);
  };

  const handleSaveTemplate = async () => {
    if (!logoUrl) return;
    const name = templateName.trim() || `${business.trim() || 'Business'} logo`;
    setSavingTemplate(true);
    const { error } = await supabase
      .from('logo_templates')
      .insert({ name, logo_url: logoUrl, business_id: businessId })
      .select()
      .single();
    setSavingTemplate(false);
    if (error) {
      setLogoError(error.message);
      return;
    }
    setTemplateName('');
    setShowSaveTemplate(false);
    await fetchLogoTemplates();
  };

  const handleApplyTemplate = (t: LogoTemplate) => {
    setLogoUrl(t.logo_url);
  };

  const handleDeleteTemplate = async (id: string) => {
    const { error } = await supabase.from('logo_templates').delete().eq('id', id).eq('business_id', businessId);
    if (error) return;
    await fetchLogoTemplates();
  };

  const handleSave = async () => {
    setSaving(true);
    setSaveError(null);

    const payload = {
      business_id: businessId,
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
      logo_url: logoUrl,
      expiry_date: expiryDate || null,
      scope_exclusions: scopeExclusions.trim() || null,
      payment_terms: paymentTerms.trim() || null,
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
    setExpiryDate('');
    setScopeExclusions('');
    setPaymentTerms('');
    setLogoUrl(null);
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
    setExpiryDate(q.expiry_date || '');
    setScopeExclusions(q.scope_exclusions || '');
    setPaymentTerms(q.payment_terms || '');
    setLogoUrl(q.logo_url);
  };

  const handleDeleteQuote = async (id: string) => {
    const { error } = await supabase.from('quotes').delete().eq('id', id).eq('business_id', businessId);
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
      <div className="biz-bar">
        <span className="biz-bar-label">Business ID: {businessId.slice(0, 16)}…</span>
        <button className="biz-bar-btn" onClick={() => setShowPricing((v) => !v)}>
          {showPricing ? 'Hide plans' : 'View plans'}
        </button>
      </div>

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

      {showPricing && (
        <section className="pricing-section">
          <div className="pricing-header">
            <p className="eyebrow">PRICING</p>
            <h2>Choose your plan</h2>
          </div>
          <div className="pricing-grid">
            {tiers.map((tier) => (
              <div
                key={tier.id}
                className={`pricing-card ${tier.current ? 'current' : ''} ${tier.locked ? 'locked' : ''}`}
              >
                {tier.current && <span className="pricing-badge">Current plan</span>}
                {tier.locked && <span className="pricing-badge locked-badge">Coming soon</span>}
                <h3 className="pricing-name">{tier.name}</h3>
                <p className="pricing-price">{tier.price}</p>
                <p className="pricing-tagline">{tier.tagline}</p>
                <ul className="pricing-features">
                  {tier.features.map((f, i) => (
                    <li key={i}>
                      <span className="pricing-check" aria-hidden="true">✓</span>
                      {f}
                    </li>
                  ))}
                </ul>
                <button
                  className={`pricing-cta ${tier.current ? 'current' : ''}`}
                  disabled={tier.current || tier.locked}
                >
                  {tier.current ? 'Active' : tier.locked ? 'Coming soon' : 'Select'}
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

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
              logoUrl,
              expiryDate,
              scopeExclusions,
              paymentTerms,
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

          {/* Logo upload section */}
          <div className="logo-section">
            <label className="logo-label">Business logo (optional)</label>
            {logoUrl ? (
              <div className="logo-preview-row">
                <img src={logoUrl} alt="Business logo" className="logo-preview-img" />
                <div className="logo-preview-actions">
                  <button className="logo-mini-btn" onClick={handleRemoveLogo}>
                    Remove
                  </button>
                  <button
                    className="logo-mini-btn primary"
                    onClick={() => setShowSaveTemplate((v) => !v)}
                  >
                    Save as template
                  </button>
                </div>
              </div>
            ) : (
              <div className="logo-upload-area">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg"
                  onChange={handleLogoUpload}
                  className="logo-file-input"
                  id="logo-file"
                />
                <label htmlFor="logo-file" className="logo-upload-label">
                  {logoUploading ? 'Uploading…' : 'Click to upload a logo'}
                </label>
                <p className="logo-upload-hint">PNG or JPG, recommended size 300×100</p>
              </div>
            )}
            {logoError && <p className="logo-error">{logoError}</p>}

            {showSaveTemplate && logoUrl && (
              <div className="save-template-row">
                <input
                  type="text"
                  value={templateName}
                  onChange={(e) => setTemplateName(e.target.value)}
                  placeholder="Template name (e.g. My Company Logo)"
                  className="template-name-input"
                />
                <button
                  className="logo-mini-btn primary"
                  onClick={handleSaveTemplate}
                  disabled={savingTemplate}
                >
                  {savingTemplate ? 'Saving…' : 'Save'}
                </button>
              </div>
            )}

            {/* Saved logo templates */}
            {logoTemplates.length > 0 && (
              <div className="template-list">
                <p className="template-list-title">Saved logo templates</p>
                <div className="template-items">
                  {logoTemplates.map((t) => (
                    <div key={t.id} className="template-item">
                      <button
                        className="template-item-btn"
                        onClick={() => handleApplyTemplate(t)}
                        title={t.name}
                      >
                        <img src={t.logo_url} alt={t.name} className="template-thumb" />
                        <span className="template-name-text">{t.name}</span>
                      </button>
                      <button
                        className="template-item-delete"
                        onClick={() => handleDeleteTemplate(t.id)}
                        aria-label="Delete template"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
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

          <label>
            Quote expiry date (optional)
            <input
              type="date"
              value={expiryDate}
              onChange={(e) => setExpiryDate(e.target.value)}
            />
          </label>

          <label>
            Scope & exclusions (optional)
            <textarea
              value={scopeExclusions}
              onChange={(e) => setScopeExclusions(e.target.value)}
              placeholder="List what is included and excluded from the project scope"
              rows={3}
            />
          </label>

          <label>
            Payment terms (optional)
            <textarea
              value={paymentTerms}
              onChange={(e) => setPaymentTerms(e.target.value)}
              placeholder="e.g. 50% deposit on acceptance, 50% on completion. Net 15."
              rows={2}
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
              <div className="quote-top-left">
                {logoUrl ? (
                  <img src={logoUrl} alt="Business logo" className="quote-logo" />
                ) : (
                  <p className="eyebrow">QUOTATION PREVIEW</p>
                )}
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
              {expiryDate && (
                <div>
                  <span>VALID UNTIL</span>
                  <strong>
                    {new Date(expiryDate + 'T00:00').toLocaleDateString('en-IE', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </strong>
                </div>
              )}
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

            {(scopeExclusions.trim() || paymentTerms.trim()) && (
              <div className="quote-terms">
                {scopeExclusions.trim() && (
                  <div className="terms-block">
                    <p className="terms-label">SCOPE & EXCLUSIONS</p>
                    <p className="terms-text">{scopeExclusions.trim()}</p>
                  </div>
                )}
                {paymentTerms.trim() && (
                  <div className="terms-block">
                    <p className="terms-label">PAYMENT TERMS</p>
                    <p className="terms-text">{paymentTerms.trim()}</p>
                  </div>
                )}
              </div>
            )}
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
