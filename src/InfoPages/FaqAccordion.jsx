'use client';

import React, { useMemo, useState } from 'react';
import { ChevronDown, Search } from 'lucide-react';

export default function FaqAccordion({ faqs = [], categories = [] }) {
  const [activeCategory, setActiveCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [openIndex, setOpenIndex] = useState(0);

  const allTabs = useMemo(() => ['All', ...categories], [categories]);

  const filteredFaqs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return faqs.filter((item) => {
      const catMatch = activeCategory === 'All' || item.category === activeCategory;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [faqs, activeCategory, searchQuery]);

  return (
    <div>
      <div className="ip-faq-toolbar">
        <div className="ip-faq-search-wrap">
          <span className="ip-faq-search-icon" aria-hidden="true">
            <Search size={18} />
          </span>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setOpenIndex(0);
            }}
            placeholder="Search frequently asked questions..."
            aria-label="Search FAQs"
            className="ip-faq-search"
          />
        </div>

        <div className="ip-faq-tabs" role="tablist" aria-label="FAQ categories">
          {allTabs.map((tab) => {
            const active = activeCategory === tab;
            return (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setActiveCategory(tab);
                  setOpenIndex(0);
                }}
                className={`ip-faq-tab${active ? ' ip-faq-tab--active' : ''}`}
              >
                {tab}
              </button>
            );
          })}
        </div>
      </div>

      {filteredFaqs.length === 0 ? (
        <div className="ip-faq-empty">
          No questions matched &ldquo;{searchQuery.trim()}&rdquo;. Try another keyword or reach out via our Contact page.
        </div>
      ) : (
        <div className="ip-faq-list">
          {filteredFaqs.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <article
                key={item.question}
                className={`ip-faq-item${isOpen ? ' ip-faq-item--open' : ''}`}
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                  className="ip-faq-trigger"
                >
                  <span className="ip-faq-q-wrap">
                    <span className="ip-faq-cat">{item.category}</span>
                    <span className="ip-faq-q">{item.question}</span>
                  </span>
                  <span className="ip-faq-chevron" aria-hidden="true">
                    <ChevronDown size={17} />
                  </span>
                </button>
                {isOpen && <div className="ip-faq-answer">{item.answer}</div>}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
