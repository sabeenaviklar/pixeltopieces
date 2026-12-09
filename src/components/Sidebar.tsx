"use client";
import Link from 'next/link';
import { useState } from 'react';
import { categoriesData } from '@/lib/categories';

export default function Sidebar() {
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  const closeAll = () => {
    setActiveCategory(null);
    setIsOpen(false);
  };

  const hoveredData = categoriesData.find(c => c.name === activeCategory);

  return (
    <>
      <button
        type="button"
        className="sidebar-toggle"
        aria-label="Open menu"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(true)}
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="3" y1="6" x2="21" y2="6"></line><line x1="3" y1="12" x2="21" y2="12"></line><line x1="3" y1="18" x2="21" y2="18"></line></svg>
      </button>
      {isOpen && <div className="sidebar-backdrop" onClick={closeAll} />}

      <aside className={`sidebar ${isOpen ? 'open' : ''}`} onMouseLeave={() => setActiveCategory(null)}>
        <button type="button" className="sidebar-close" aria-label="Close menu" onClick={closeAll}>
          &times;
        </button>
        <div className="sidebar-logo">
          <Link href="/" onClick={closeAll}>PixelToPieces</Link>
        </div>
        
        <div className="sidebar-section">
          <h4 className="sidebar-title">Categories</h4>
          <ul className="sidebar-list">
            {categoriesData.map((cat, idx) => (
              <li 
                key={idx} 
                className="sidebar-item" 
                onMouseEnter={() => setActiveCategory(cat.name)}
              >
                <Link href={`/category/${cat.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`} className={`sidebar-link ${activeCategory === cat.name ? 'active' : ''}`} onClick={closeAll}>
                  {cat.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        
        <div className="sidebar-footer">
          <p>PixelToPieces v1.0.0</p>
          <p>Built with ❤️ by the open source community.</p>
        </div>
      </aside>

      {/* Mega Menu Panel */}
      {hoveredData && hoveredData.subCategories.length > 0 && (
        <div 
          className="mega-menu"
          onMouseEnter={() => setActiveCategory(hoveredData.name)}
          onMouseLeave={() => setActiveCategory(null)}
        >
          <button type="button" className="mega-menu-close" onClick={() => setActiveCategory(null)}>
            &larr; Back
          </button>
          <div className="mega-menu-content">
            {hoveredData.subCategories.map((group, gIdx) => (
              <div key={gIdx} className="mega-menu-column">
                <h3 className="mega-menu-title">{group.title}</h3>
                <ul className="mega-menu-list">
                  {group.items.map((item, iIdx) => (
                    <li key={iIdx}>
                      <Link href={`/product/${item.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`} className="mega-menu-link" onClick={closeAll}>
                        {item.name}
                        {item.isNew && <span className="badge-new" style={{marginLeft: '0.5rem', marginBottom: 0, padding: '0.1rem 0.4rem', fontSize: '0.6rem'}}>NEW</span>}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="mega-menu-footer">
            <Link href={`/category/${hoveredData.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`} onClick={closeAll} style={{fontWeight: 700, color: 'var(--primary-color)'}}>
              See All {hoveredData.name}
            </Link>
          </div>
        </div>
      )}
    </>
  );
}
