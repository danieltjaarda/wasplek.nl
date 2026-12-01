import React, { useState, useRef, useEffect } from 'react';
import { Info, X, ChevronDown } from 'lucide-react';

interface KlarnaWidgetProps {
  price: number;
  className?: string;
}

export default function KlarnaWidget({ price, className = "" }: KlarnaWidgetProps) {
  const installmentAmount = (price / 3).toFixed(2);
  const [isOpen, setIsOpen] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);
  const [contentHeight, setContentHeight] = useState(0);

  useEffect(() => {
    if (contentRef.current) {
      setContentHeight(contentRef.current.scrollHeight);
    }
  }, [isOpen, price]);
  
  return (
    <div className={`rounded-xl overflow-hidden ${className}`}>
      {/* Header bar - clickable */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full rounded-xl p-3 flex items-center justify-between hover:opacity-90 transition-colors"
        style={{ backgroundColor: '#edeeed' }}
      >
        <div className="flex items-center space-x-3">
          <img 
            src="/svg icons/klarna.svg" 
            alt="Klarna" 
            className="h-5 w-auto"
          />
          <span className="text-sm text-gray-900 font-medium">
            Betaal in 3 delen
          </span>
          <Info className="w-3.5 h-3.5 text-gray-900" />
        </div>
        
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-gray-900">
            3x €{installmentAmount}
          </span>
          <ChevronDown 
            className="w-4 h-4 text-gray-900 transition-transform duration-300" 
            style={{ transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)' }}
          />
        </div>
      </button>

      {/* Expandable content - smooth accordion */}
      <div 
        style={{ 
          maxHeight: isOpen ? `${contentHeight}px` : '0px',
          opacity: isOpen ? 1 : 0,
          transition: 'max-height 0.4s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.3s ease',
          overflow: 'hidden',
        }}
      >
        <div ref={contentRef} className="pt-3 pb-1">
          <div className="bg-white border border-gray-100 rounded-xl p-5 space-y-4">
            {/* Payment schedule */}
            <div className="bg-pink-50 rounded-lg p-4">
              <h3 className="font-semibold text-gray-900 mb-3 text-sm">
                Betaal in 3 gelijke delen
              </h3>
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="bg-white rounded-lg py-2 px-1">
                  <div className="text-[10px] text-gray-900 mb-0.5">Vandaag</div>
                  <div className="text-sm font-bold text-gray-900">€{installmentAmount}</div>
                </div>
                <div className="bg-white rounded-lg py-2 px-1">
                  <div className="text-[10px] text-gray-900 mb-0.5">30 dagen</div>
                  <div className="text-sm font-bold text-gray-900">€{installmentAmount}</div>
                </div>
                <div className="bg-white rounded-lg py-2 px-1">
                  <div className="text-[10px] text-gray-900 mb-0.5">60 dagen</div>
                  <div className="text-sm font-bold text-gray-900">€{installmentAmount}</div>
                </div>
              </div>
            </div>

            {/* Benefits */}
            <div className="flex items-center gap-4 text-xs text-gray-900">
              <div className="flex items-center gap-1.5">
                <div className="w-1.5 h-1.5 bg-pink-400 rounded-full"></div>
                <span>Geen rente</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-1.5 h-1.5 bg-pink-400 rounded-full"></div>
                <span>Geen extra kosten</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-1.5 h-1.5 bg-pink-400 rounded-full"></div>
                <span>Automatisch</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
