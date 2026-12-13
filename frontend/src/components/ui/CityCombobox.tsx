import React, { useState, useRef, useEffect, useMemo, useId } from 'react';
import { Search, ChevronDown, Check, X } from 'lucide-react';

export interface CityItem {
  cidade: string;
  uf: string;
  label: string;
}

export const CIDADES_BRASIL: CityItem[] = [
  { cidade: 'São Paulo', uf: 'SP', label: 'São Paulo - SP' },
  { cidade: 'Rio de Janeiro', uf: 'RJ', label: 'Rio de Janeiro - RJ' },
  { cidade: 'Brasília', uf: 'DF', label: 'Brasília - DF' },
  { cidade: 'Belo Horizonte', uf: 'MG', label: 'Belo Horizonte - MG' },
  { cidade: 'Curitiba', uf: 'PR', label: 'Curitiba - PR' },
  { cidade: 'Porto Alegre', uf: 'RS', label: 'Porto Alegre - RS' },
  { cidade: 'Salvador', uf: 'BA', label: 'Salvador - BA' },
  { cidade: 'Fortaleza', uf: 'CE', label: 'Fortaleza - CE' },
  { cidade: 'Recife', uf: 'PE', label: 'Recife - PE' },
  { cidade: 'Goiânia', uf: 'GO', label: 'Goiânia - GO' },
  { cidade: 'Belém', uf: 'PA', label: 'Belém - PA' },
  { cidade: 'Manaus', uf: 'AM', label: 'Manaus - AM' },
  { cidade: 'Campinas', uf: 'SP', label: 'Campinas - SP' },
  { cidade: 'São Luís', uf: 'MA', label: 'São Luís - MA' },
  { cidade: 'Maceió', uf: 'AL', label: 'Maceió - AL' },
  { cidade: 'Natal', uf: 'RN', label: 'Natal - RN' },
  { cidade: 'Teresina', uf: 'PI', label: 'Teresina - PI' },
  { cidade: 'João Pessoa', uf: 'PB', label: 'João Pessoa - PB' },
  { cidade: 'Aracaju', uf: 'SE', label: 'Aracaju - SE' },
  { cidade: 'Cuiabá', uf: 'MT', label: 'Cuiabá - MT' },
  { cidade: 'Campo Grande', uf: 'MS', label: 'Campo Grande - MS' },
  { cidade: 'Florianópolis', uf: 'SC', label: 'Florianópolis - SC' },
  { cidade: 'Vitória', uf: 'ES', label: 'Vitória - ES' },
  { cidade: 'Guarulhos', uf: 'SP', label: 'Guarulhos - SP' },
  { cidade: 'São Bernardo do Campo', uf: 'SP', label: 'São Bernardo do Campo - SP' },
  { cidade: 'Santo André', uf: 'SP', label: 'Santo André - SP' },
  { cidade: 'Osasco', uf: 'SP', label: 'Osasco - SP' },
  { cidade: 'Ribeirão Preto', uf: 'SP', label: 'Ribeirão Preto - SP' },
  { cidade: 'Sorocaba', uf: 'SP', label: 'Sorocaba - SP' },
  { cidade: 'São José dos Campos', uf: 'SP', label: 'São José dos Campos - SP' },
  { cidade: 'Santos', uf: 'SP', label: 'Santos - SP' },
  { cidade: 'São José do Rio Preto', uf: 'SP', label: 'São José do Rio Preto - SP' },
  { cidade: 'Piracicaba', uf: 'SP', label: 'Piracicaba - SP' },
  { cidade: 'Bauru', uf: 'SP', label: 'Bauru - SP' },
  { cidade: 'Jundiaí', uf: 'SP', label: 'Jundiaí - SP' },
  { cidade: 'Niterói', uf: 'RJ', label: 'Niterói - RJ' },
  { cidade: 'Duque de Caxias', uf: 'RJ', label: 'Duque de Caxias - RJ' },
  { cidade: 'Uberlândia', uf: 'MG', label: 'Uberlândia - MG' },
  { cidade: 'Contagem', uf: 'MG', label: 'Contagem - MG' },
  { cidade: 'Juiz de Fora', uf: 'MG', label: 'Juiz de Fora - MG' },
  { cidade: 'Londrina', uf: 'PR', label: 'Londrina - PR' },
  { cidade: 'Maringá', uf: 'PR', label: 'Maringá - PR' },
  { cidade: 'Joinville', uf: 'SC', label: 'Joinville - SC' },
  { cidade: 'Blumenau', uf: 'SC', label: 'Blumenau - SC' },
  { cidade: 'Caxias do Sul', uf: 'RS', label: 'Caxias do Sul - RS' },
  { cidade: 'Canoas', uf: 'RS', label: 'Canoas - RS' },
  { cidade: 'Pelotas', uf: 'RS', label: 'Pelotas - RS' },
  { cidade: 'Anápolis', uf: 'GO', label: 'Anápolis - GO' },
  { cidade: 'Aparecida de Goiânia', uf: 'GO', label: 'Aparecida de Goiânia - GO' },
  { cidade: 'Feira de Santana', uf: 'BA', label: 'Feira de Santana - BA' },
  { cidade: 'Vitória da Conquista', uf: 'BA', label: 'Vitória da Conquista - BA' },
  { cidade: 'Vila Velha', uf: 'ES', label: 'Vila Velha - ES' },
  { cidade: 'Serra', uf: 'ES', label: 'Serra - ES' },
  { cidade: 'Porto Velho', uf: 'RO', label: 'Porto Velho - RO' },
  { cidade: 'Palmas', uf: 'TO', label: 'Palmas - TO' },
  { cidade: 'Boa Vista', uf: 'RR', label: 'Boa Vista - RR' },
  { cidade: 'Rio Branco', uf: 'AC', label: 'Rio Branco - AC' },
  { cidade: 'Macapá', uf: 'AP', label: 'Macapá - AP' },
];

export interface CityComboboxProps {
  label?: string;
  value: string;
  onChange: (value: string, item?: CityItem) => void;
  mode?: 'cidade' | 'cidade_uf';
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  error?: string;
  className?: string;
}

export const CityCombobox: React.FC<CityComboboxProps> = ({
  label,
  value,
  onChange,
  mode = 'cidade',
  placeholder = 'Pesquise ou digite a cidade...',
  required = false,
  disabled = false,
  error,
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState(value || '');
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const baseId = useId();
  const inputId = `${baseId}-input`;
  const listboxId = `${baseId}-listbox`;
  const errorId = `${baseId}-error`;

  // Sincroniza query com value externo
  useEffect(() => {
    setQuery(value || '');
  }, [value]);

  // Fecha ao clicar fora
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setHighlightedIndex(-1);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const filteredCities = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return CIDADES_BRASIL.slice(0, 15);
    }
    return CIDADES_BRASIL.filter(
      (c) =>
        c.cidade.toLowerCase().includes(q) ||
        c.uf.toLowerCase().includes(q) ||
        c.label.toLowerCase().includes(q)
    ).slice(0, 15);
  }, [query]);

  const handleSelect = (item: CityItem) => {
    const val = mode === 'cidade_uf' ? item.label : item.cidade;
    setQuery(val);
    onChange(val, item);
    setIsOpen(false);
    setHighlightedIndex(-1);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const text = e.target.value;
    setQuery(text);
    onChange(text);
    setIsOpen(true);
    setHighlightedIndex(-1);
  };

  const handleClear = () => {
    setQuery('');
    onChange('');
    setIsOpen(true);
    setHighlightedIndex(-1);
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (disabled) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
        setHighlightedIndex(filteredCities.length > 0 ? 0 : -1);
      } else if (filteredCities.length > 0) {
        setHighlightedIndex((prev) => (prev + 1) % filteredCities.length);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (isOpen && filteredCities.length > 0) {
        setHighlightedIndex((prev) => (prev <= 0 ? filteredCities.length - 1 : prev - 1));
      }
    } else if (e.key === 'Enter' && isOpen && highlightedIndex >= 0 && filteredCities[highlightedIndex]) {
      e.preventDefault();
      handleSelect(filteredCities[highlightedIndex]);
    } else if (e.key === 'Escape' && isOpen) {
      e.preventDefault();
      e.stopPropagation();
      setIsOpen(false);
      setHighlightedIndex(-1);
    }
  };

  const activeDescendantId =
    isOpen && highlightedIndex >= 0 && filteredCities[highlightedIndex]
      ? `${listboxId}-opt-${highlightedIndex}`
      : undefined;

  return (
    <div ref={containerRef} className={`relative w-full text-left ${className}`}>
      {label && (
        <label htmlFor={inputId} className="block text-[13px] font-semibold text-[#1B2A41] mb-1.5">
          {label}{' '}
          {required && (
            <>
              <span className="text-[#7A2E2E]" aria-hidden="true">*</span>
              <span className="sr-only">(obrigatório)</span>
            </>
          )}
        </label>
      )}

      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#465A78]">
          <Search className="w-4 h-4" aria-hidden="true" />
        </div>

        <input
          ref={inputRef}
          id={inputId}
          type="text"
          role="combobox"
          aria-expanded={isOpen}
          aria-controls={listboxId}
          aria-autocomplete="list"
          aria-activedescendant={activeDescendantId}
          aria-required={required || undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          disabled={disabled}
          placeholder={placeholder}
          value={query}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          onFocus={() => {
            if (!disabled) setIsOpen(true);
          }}
          className={`w-full min-h-[44px] py-2 pl-9 pr-16 bg-[#F1F5FB] border rounded-lg text-[15px] text-[#1B2A41] placeholder:text-[#465A78] transition-all disabled:opacity-75 disabled:cursor-not-allowed ${
            error ? 'border-[#7A2E2E]' : 'border-[#6B84A6]'
          }`}
        />

        <div className="absolute inset-y-0 right-0 pr-2.5 flex items-center space-x-1">
          {query && !disabled && (
            <button
              type="button"
              onClick={handleClear}
              aria-label="Limpar cidade selecionada"
              className="p-1 text-[#465A78] hover:text-[#1B2A41] rounded cursor-pointer"
              title="Limpar campo"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            disabled={disabled}
            onClick={() => !disabled && setIsOpen((prev) => !prev)}
            aria-label={isOpen ? 'Fechar lista de cidades' : 'Abrir lista de cidades'}
            className="p-1 text-[#465A78] hover:text-[#1B2A41] rounded cursor-pointer"
          >
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      {error && (
        <span id={errorId} role="alert" className="text-xs text-[#7A2E2E] font-medium mt-1 block">
          {error}
        </span>
      )}
      {!disabled && (
        <p className="text-[12px] text-[#465A78] mt-1">
          Digite para filtrar sugestões ou informe manualmente.
        </p>
      )}

      {/* Caixa de Sugestões / Dropdown ao pesquisar */}
      {isOpen && !disabled && (
        <div className="absolute z-[100] left-0 right-0 mt-1.5 bg-white border border-[#C5D3E6] rounded-xl shadow-xl max-h-60 overflow-y-auto animate-fadeIn">
          <div className="p-2 border-b border-[#F1F5FB] bg-[#F7F9FC] text-[11px] font-semibold text-[#465A78] uppercase tracking-wider flex justify-between items-center">
            <span>Opções para escolher</span>
            <span className="text-[10px] text-[#465A78]">Digite para filtrar</span>
          </div>

          {filteredCities.length === 0 ? (
            <div className="p-3.5 text-center text-[13px] text-[#465A78]">
              <p>Nenhuma cidade pré-cadastrada encontrada para "{query}".</p>
              <p className="text-[11px] text-[#465A78] mt-1">
                Pode manter o texto digitado normalmente.
              </p>
            </div>
          ) : (
            <ul id={listboxId} role="listbox" aria-label="Sugestões de cidades" className="py-1">
              {filteredCities.map((item, idx) => {
                const itemVal = mode === 'cidade_uf' ? item.label : item.cidade;
                const isSelected = query.trim().toLowerCase() === itemVal.toLowerCase();
                const isHighlighted = idx === highlightedIndex;

                return (
                  <li
                    key={item.label}
                    id={`${listboxId}-opt-${idx}`}
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => handleSelect(item)}
                    className={`px-3.5 py-2 text-[14px] cursor-pointer flex items-center justify-between transition-colors ${
                      isSelected || isHighlighted
                        ? 'bg-[#D6E4F7] text-[#1F4687] font-semibold'
                        : 'text-[#1B2A41] hover:bg-[#F1F5FB]'
                    }`}
                  >
                    <span>{mode === 'cidade_uf' ? item.label : `${item.cidade} (${item.uf})`}</span>
                    {isSelected && <Check className="w-4 h-4 text-[#1F4687]" aria-hidden="true" />}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
};
