import React, { useState, useEffect, useCallback } from 'react';
import {
  Search,
  UserPlus,
  Lock,
  Calendar,
  Edit2,
  Trash2,
  RotateCcw,
  Eye,
  AlertCircle,
  Clock,
  ShieldCheck,
  ClipboardList,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useAccessibility } from '../../hooks/useAccessibility';
import { useIsCompactViewport } from '../../hooks/useIsCompactViewport';
import type {
  PacienteListItem,
  StatusFilter,
} from '../../api/pacientes';
import {
  fetchPacientesList,
  inativarPaciente,
  reativarPaciente,
} from '../../api/pacientes';
import { Badge } from '../../components/ui/Badge';
import { Button, ButtonGroup } from '../../components/ui/Button';
import { formatDateBR, formatDateTimeBR, calculateAge } from '../../utils/masks';

interface PatientListProps {
  onNewPatient: () => void;
  onEditPatient: (id: string) => void;
  onSchedulePatient: (paciente: PacienteListItem) => void;
  onViewPatient: (id: string) => void;
  onOpenProntuario?: (id: string) => void;
}

export const PatientList: React.FC<PatientListProps> = ({
  onNewPatient,
  onEditPatient,
  onSchedulePatient,
  onViewPatient,
  onOpenProntuario,
}) => {
  const { user } = useAuth();
  const { preferences } = useAccessibility();
  const isCompactViewport = useIsCompactViewport(1023);
  const isDoutora = user?.role === 'Doutora';
  const useReflowCards = preferences.fontScale >= 150 || isCompactViewport;
  const [pacientes, setPacientes] = useState<PacienteListItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ativos');
  const [busca, setBusca] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  const carregarPacientes = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const data = await fetchPacientesList(statusFilter, busca);
      setPacientes(data);
    } catch (err: any) {
      setError(err?.message || 'Falha ao carregar lista de pacientes.');
    } finally {
      setIsLoading(false);
    }
  }, [statusFilter, busca]);

  useEffect(() => {
    const timer = setTimeout(() => {
      carregarPacientes();
    }, 250);
    return () => clearTimeout(timer);
  }, [carregarPacientes]);

  const handleInativar = async (paciente: PacienteListItem) => {
    if (!window.confirm(`Deseja inativar o cadastro do paciente "${paciente.nome_completo}"? O histórico clínico será preservado.`)) {
      return;
    }
    try {
      setError(null);
      setActionLoadingId(paciente.id);
      await inativarPaciente(paciente.id);
      await carregarPacientes();
    } catch (err: any) {
      setError(err?.message || 'Erro ao inativar paciente.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleReativar = async (paciente: PacienteListItem) => {
    try {
      setError(null);
      setActionLoadingId(paciente.id);
      await reativarPaciente(paciente.id);
      await carregarPacientes();
    } catch (err: any) {
      setError(err?.message || 'Erro ao reativar paciente.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const renderPatientActions = (p: PacienteListItem, stacked: boolean = false) => {
    const activeButtons = (
      <>
        {isDoutora && onOpenProntuario && (
          <Button
            variant="primary"
            size="sm"
            title="Abrir prontuário clínico"
            aria-label={`Abrir prontuário de ${p.nome_completo}`}
            onClick={() => onOpenProntuario(p.id)}
            className={`${stacked ? 'w-full justify-center' : ''} px-2.5 bg-[#1F4687] hover:bg-[#162C4E]`}
          >
            <ClipboardList className="w-3.5 h-3.5 mr-1 shrink-0" aria-hidden="true" />
            <span>Prontuário</span>
          </Button>
        )}
        <Button
          variant="outline"
          size="sm"
          title="Editar dados cadastrais"
          aria-label={`Editar cadastro de ${p.nome_completo}`}
          onClick={() => onEditPatient(p.id)}
          className={`${stacked ? 'w-full justify-center' : ''} px-2.5 text-[#1F4687] hover:bg-[#D6E4F7]`}
        >
          <Edit2 className="w-3.5 h-3.5 mr-1 shrink-0" aria-hidden="true" />
          <span>Editar</span>
        </Button>
        <Button
          variant="secondary"
          size="sm"
          title="Agendar sessão para este paciente"
          aria-label={`Agendar sessão para ${p.nome_completo}`}
          onClick={() => onSchedulePatient(p)}
          className={`${stacked ? 'w-full justify-center' : ''} px-2.5`}
        >
          <Calendar className="w-3.5 h-3.5 mr-1 shrink-0" aria-hidden="true" />
          <span>Agendar</span>
        </Button>
        <Button
          variant="danger"
          size="sm"
          title="Inativar paciente (soft delete)"
          aria-label={`Inativar cadastro de ${p.nome_completo}`}
          isLoading={actionLoadingId === p.id}
          loadingText="…"
          onClick={() => handleInativar(p)}
          className={`${stacked ? 'w-full justify-center' : ''} px-2.5`}
        >
          <Trash2 className="w-3.5 h-3.5 mr-1 shrink-0" aria-hidden="true" />
          <span>Inativar</span>
        </Button>
      </>
    );

    const inactiveButtons = (
      <>
        <Button
          variant="outline"
          size="sm"
          title="Visualizar dados do cadastro"
          aria-label={`Visualizar cadastro de ${p.nome_completo}`}
          onClick={() => onViewPatient(p.id)}
          className={`${stacked ? 'w-full justify-center' : ''} px-2.5 text-[#1F4687] hover:bg-[#D6E4F7]`}
        >
          <Eye className="w-3.5 h-3.5 mr-1 shrink-0" aria-hidden="true" />
          <span>Ver cadastro</span>
        </Button>
        <Button
          variant="secondary"
          size="sm"
          title="Reativar paciente"
          aria-label={`Reativar cadastro de ${p.nome_completo}`}
          isLoading={actionLoadingId === p.id}
          loadingText="…"
          onClick={() => handleReativar(p)}
          className={`${stacked ? 'w-full justify-center' : ''} px-2.5`}
        >
          <RotateCcw className="w-3.5 h-3.5 mr-1 shrink-0" aria-hidden="true" />
          <span>Reativar</span>
        </Button>
      </>
    );

    if (stacked) {
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full">
          {p.status ? activeButtons : inactiveButtons}
        </div>
      );
    }

    return <ButtonGroup>{p.status ? activeButtons : inactiveButtons}</ButtonGroup>;
  };

  return (
    <div className="space-y-6">
      {/* 1. Barra de Controle Superior Unificada */}
      <div className="bg-[#F7F9FC] border border-[#C5D3E6] rounded-[10px] p-4 flex flex-wrap items-center justify-between gap-4 shadow-sm">
        {/* Campo de Busca em tempo real */}
        <div className="relative flex-1 min-w-0 sm:min-w-[240px] w-full sm:w-auto">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#465A78] pointer-events-none" aria-hidden="true" />
          <input
            type="text"
            aria-label="Buscar paciente por nome completo"
            placeholder="Buscar paciente por nome completo…"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            className="w-full min-h-[44px] py-2 pl-10 pr-4 bg-[#F1F5FB] border border-[#A9BDD8] rounded-lg text-[15px] text-[#1B2A41] placeholder-[#465A78] transition-all"
          />
        </div>

        {/* Alternância de Visão / Filtro [ Ativos | Inativos | Todos ] */}
        <div
          role="group"
          aria-label="Filtrar pacientes por situação"
          className="inline-flex flex-wrap rounded-lg border border-[#C5D3E6] overflow-hidden shadow-sm"
        >
          <button
            type="button"
            aria-pressed={statusFilter === 'ativos'}
            onClick={() => setStatusFilter('ativos')}
            className={`min-h-[44px] py-2 px-4 text-[14px] transition-colors border-r border-[#C5D3E6] cursor-pointer ${
              statusFilter === 'ativos'
                ? 'bg-[#D6E4F7] text-[#1F4687] font-bold'
                : 'bg-[#F7F9FC] text-[#465A78] hover:bg-[#EEF3FA]'
            }`}
          >
            Ativos
          </button>
          <button
            type="button"
            aria-pressed={statusFilter === 'inativos'}
            onClick={() => setStatusFilter('inativos')}
            className={`min-h-[44px] py-2 px-4 text-[14px] transition-colors border-r border-[#C5D3E6] cursor-pointer ${
              statusFilter === 'inativos'
                ? 'bg-[#D6E4F7] text-[#1F4687] font-bold'
                : 'bg-[#F7F9FC] text-[#465A78] hover:bg-[#EEF3FA]'
            }`}
          >
            Inativos
          </button>
          <button
            type="button"
            aria-pressed={statusFilter === 'todos'}
            onClick={() => setStatusFilter('todos')}
            className={`min-h-[44px] py-2 px-4 text-[14px] transition-colors cursor-pointer ${
              statusFilter === 'todos'
                ? 'bg-[#D6E4F7] text-[#1F4687] font-bold'
                : 'bg-[#F7F9FC] text-[#465A78] hover:bg-[#EEF3FA]'
            }`}
          >
            Todos
          </button>
        </div>

        {/* Ação Novo Paciente */}
        <Button onClick={onNewPatient} variant="primary" className="px-5">
          <UserPlus className="w-4 h-4 mr-2 shrink-0" aria-hidden="true" />
          <span>Novo paciente</span>
        </Button>
      </div>

      {/* 2. Faixa de Acesso e Sigilo Clínico (Exibida apenas para recepção / secretária) */}
      {!isDoutora && (
        <div className="a11y-alert-info bg-[#D6E4F7] border border-[#A9BDD8] rounded-[10px] p-3.5 flex flex-wrap items-center justify-between gap-2 text-[13px] text-[#1F4687] shadow-sm">
          <div className="flex items-center space-x-2.5 min-w-0">
            <div className="w-7 h-7 rounded-full bg-[#2B5FAE] text-white flex items-center justify-center shrink-0" aria-hidden="true">
              <Lock className="w-3.5 h-3.5" />
            </div>
            <div>
              <span className="font-semibold">Nível de Acesso da Recepção:</span>{' '}
              Visualização de cadastro e horários operacionais. Anamneses, notas clínicas e laudos são confidenciais e exclusivos da doutora.
            </div>
          </div>
          <div className="flex items-center text-[12px] font-medium text-[#1F4687] bg-white/60 px-2.5 py-1 rounded-md border border-[#A9BDD8]/50 shrink-0">
            <ShieldCheck className="w-3.5 h-3.5 mr-1 text-[#2B5FAE]" aria-hidden="true" />
            <span>LGPD Ativa</span>
          </div>
        </div>
      )}

      {/* 3. Tabela de Pacientes */}
      <div className="bg-[#F7F9FC] border border-[#C5D3E6] rounded-[10px] overflow-hidden shadow-sm">
        {error && (
          <div
            role="alert"
            aria-live="assertive"
            aria-atomic="true"
            className="a11y-alert-error p-4 bg-[#EBDCDC] border-b border-[#CDA5A5] text-[#7A2E2E] text-[14px] flex items-center justify-between gap-3"
          >
            <div className="flex items-center min-w-0">
              <AlertCircle className="w-4 h-4 mr-2 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => setError(null)}
              aria-label="Fechar mensagem de erro"
              className="text-[#7A2E2E] hover:opacity-75 p-1 rounded shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {useReflowCards ? (
          <div className="divide-y divide-[#D3DEEE]" aria-busy={isLoading || undefined}>
            {isLoading ? (
              <div role="status" aria-live="polite" className="p-8 text-center text-[#465A78]">
                Carregando pacientes…
              </div>
            ) : pacientes.length === 0 ? (
              <div className="py-12 px-4 text-center">
                <div className="max-w-md mx-auto space-y-3">
                  <p className="text-[15px] font-medium text-[#1B2A41]">
                    Nenhum paciente encontrado com os filtros atuais.
                  </p>
                  <p className="text-[13px] text-[#465A78]">
                    {busca
                      ? `Nenhum registro corresponde ao termo "${busca}". Verifique a digitação ou limpe a busca.`
                      : statusFilter === 'inativos'
                      ? 'Não existem pacientes inativos cadastrados no momento.'
                      : 'A clínica ainda não possui pacientes cadastrados nesta visão.'}
                  </p>
                  <Button onClick={onNewPatient} variant="primary" size="sm" className="mt-2">
                    <UserPlus className="w-4 h-4 mr-1.5" aria-hidden="true" />
                    Cadastrar primeiro paciente
                  </Button>
                </div>
              </div>
            ) : (
              <ul aria-label="Lista de pacientes cadastrados" className="divide-y divide-[#D3DEEE]">
                {pacientes.map((p, idx) => {
                  const isZebra = idx % 2 === 1;
                  const rowBg = !p.status
                    ? isZebra
                      ? 'bg-[#EEF3FA]/60 text-[#465A78]'
                      : 'bg-[#F7F9FC] text-[#465A78]'
                    : isZebra
                    ? 'bg-[#EEF3FA] text-[#1B2A41]'
                    : 'bg-[#F7F9FC] text-[#1B2A41]';
                  const ageStr = calculateAge(p.data_nascimento);

                  return (
                    <li key={p.id} className={`${rowBg} p-4 sm:p-5 space-y-4`}>
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-semibold text-[16px] text-[#1F4687] break-words">
                            {p.nome_completo}
                          </div>
                          <div className="text-[13px] text-[#465A78]">
                            Sexo: {p.sexo}
                          </div>
                        </div>
                        <Badge variant={p.status ? 'ativo' : 'inativo'}>
                          {p.status ? 'Ativo' : 'Inativo'}
                        </Badge>
                      </div>

                      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[14px]">
                        <div>
                          <dt className="text-[12px] font-semibold uppercase tracking-wide text-[#465A78]">
                            Nascimento / Idade
                          </dt>
                          <dd className="font-medium text-[#1B2A41]">
                            {formatDateBR(p.data_nascimento)} {ageStr ? `(${ageStr})` : ''}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[12px] font-semibold uppercase tracking-wide text-[#465A78]">
                            Responsável Legal
                          </dt>
                          <dd className="font-medium text-[#1B2A41] break-words">
                            {p.responsavel_principal || 'Não informado'}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[12px] font-semibold uppercase tracking-wide text-[#465A78]">
                            Contato
                          </dt>
                          <dd className="font-mono text-[13px] text-[#1B2A41] break-words">
                            {p.contato_principal || '—'}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[12px] font-semibold uppercase tracking-wide text-[#465A78]">
                            Próxima Sessão
                          </dt>
                          <dd>
                            {p.proxima_sessao ? (
                              <span className="inline-flex items-center text-[13px] text-[#1F5E4B] font-medium bg-[#D5EBE3]/50 px-2 py-1 rounded border border-[#9CCBB9]">
                                <Clock className="w-3.5 h-3.5 mr-1.5 shrink-0" aria-hidden="true" />
                                {formatDateTimeBR(p.proxima_sessao)}
                              </span>
                            ) : (
                              <span className="text-[13px] text-[#465A78] italic">
                                Nenhuma agendada
                              </span>
                            )}
                          </dd>
                        </div>
                      </dl>

                      <div className="pt-2 border-t border-[#C5D3E6]/70">
                        {renderPatientActions(p, true)}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        ) : (
        <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Tabela de pacientes">
          <table className="w-full text-left border-collapse" aria-busy={isLoading || undefined}>
            <caption className="sr-only">Lista de pacientes cadastrados</caption>
            <thead>
              <tr className="bg-[#DDE8F6] border-b border-[#C5D3E6] text-[#1F4687] text-[13px] font-semibold tracking-wider uppercase">
                <th scope="col" className="py-3.5 px-5">Paciente</th>
                <th scope="col" className="py-3.5 px-4">Nascimento / Idade</th>
                <th scope="col" className="py-3.5 px-4">Responsável Legal</th>
                <th scope="col" className="py-3.5 px-4">Contato</th>
                <th scope="col" className="py-3.5 px-4">Próxima Sessão</th>
                <th scope="col" className="py-3.5 px-4">Situação</th>
                <th scope="col" className="py-3.5 px-5 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D3DEEE] text-[14px]">
              {isLoading ? (
                // Skeleton loading (RNF06)
                Array.from({ length: 5 }).map((_, idx) => (
                  <tr key={idx} className={idx % 2 === 0 ? 'bg-[#F7F9FC]' : 'bg-[#EEF3FA]'}>
                    <td className="py-4 px-5">
                      <div className="h-4 bg-[#DDE8F6] rounded w-40 animate-pulse"></div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="h-4 bg-[#DDE8F6] rounded w-24 animate-pulse"></div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="h-4 bg-[#DDE8F6] rounded w-32 animate-pulse"></div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="h-4 bg-[#DDE8F6] rounded w-28 animate-pulse"></div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="h-4 bg-[#DDE8F6] rounded w-36 animate-pulse"></div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="h-5 bg-[#DDE8F6] rounded-full w-16 animate-pulse"></div>
                    </td>
                    <td className="py-4 px-5 text-right">
                      <div className="h-8 bg-[#DDE8F6] rounded w-28 ml-auto animate-pulse"></div>
                    </td>
                  </tr>
                ))
              ) : pacientes.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 px-4 text-center">
                    <div className="max-w-md mx-auto space-y-3">
                      <p className="text-[15px] font-medium text-[#1B2A41]">
                        Nenhum paciente encontrado com os filtros atuais.
                      </p>
                      <p className="text-[13px] text-[#465A78]">
                        {busca
                          ? `Nenhum registro corresponde ao termo "${busca}". Verifique a digitação ou limpe a busca.`
                          : statusFilter === 'inativos'
                          ? 'Não existem pacientes inativos cadastrados no momento.'
                          : 'A clínica ainda não possui pacientes cadastrados nesta visão.'}
                      </p>
                      <Button onClick={onNewPatient} variant="primary" size="sm" className="mt-2">
                        <UserPlus className="w-4 h-4 mr-1.5" />
                        Cadastrar primeiro paciente
                      </Button>
                    </div>
                  </td>
                </tr>
              ) : (
                pacientes.map((p, idx) => {
                  const isZebra = idx % 2 === 1;
                  const rowBg = !p.status
                    ? isZebra
                      ? 'bg-[#EEF3FA]/60 text-[#465A78]'
                      : 'bg-[#F7F9FC] text-[#465A78]'
                    : isZebra
                    ? 'bg-[#EEF3FA] text-[#1B2A41]'
                    : 'bg-[#F7F9FC] text-[#1B2A41]';

                  const ageStr = calculateAge(p.data_nascimento);

                  return (
                    <tr
                      key={p.id}
                      className={`${rowBg} hover:bg-[#D6E4F7]/40 transition-colors`}
                    >
                      {/* Paciente */}
                      <td className="py-3.5 px-5">
                        <div className="font-semibold text-[15px] text-[#1F4687]">
                          {p.nome_completo}
                        </div>
                        <div className="text-[12px] text-[#465A78]">
                          Sexo: {p.sexo}
                        </div>
                      </td>

                      {/* Nascimento / Idade */}
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-[#1B2A41]">
                          {formatDateBR(p.data_nascimento)}
                        </div>
                        {ageStr && (
                          <div className="text-[12px] text-[#465A78] font-normal">
                            ({ageStr})
                          </div>
                        )}
                      </td>

                      {/* Responsável Legal */}
                      <td className="py-3.5 px-4">
                        <div className="font-medium">
                          {p.responsavel_principal || 'Não informado'}
                        </div>
                      </td>

                      {/* Contato */}
                      <td className="py-3.5 px-4">
                        <div className="font-mono text-[13px] text-[#1B2A41]">
                          {p.contato_principal || '—'}
                        </div>
                      </td>

                      {/* Próxima Sessão */}
                      <td className="py-3.5 px-4">
                        {p.proxima_sessao ? (
                          <div className="flex items-center text-[13px] text-[#1F5E4B] font-medium bg-[#D5EBE3]/50 px-2 py-1 rounded border border-[#9CCBB9]">
                            <Clock className="w-3.5 h-3.5 mr-1.5 shrink-0" />
                            {formatDateTimeBR(p.proxima_sessao)}
                          </div>
                        ) : (
                          <span className="text-[13px] text-[#465A78] italic">
                            Nenhuma agendada
                          </span>
                        )}
                      </td>

                      {/* Situação */}
                      <td className="py-3.5 px-4">
                        <Badge variant={p.status ? 'ativo' : 'inativo'}>
                          {p.status ? 'Ativo' : 'Inativo'}
                        </Badge>
                      </td>

                      {/* Ações agrupadas */}
                      <td className="py-3.5 px-5 text-right">
                        {renderPatientActions(p)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        )}

        {/* 4. Rodapé Informativo */}
        <div className="bg-[#DDE8F6]/60 px-5 py-3 border-t border-[#C5D3E6] flex items-center justify-end text-[12px] text-[#465A78]">
          <div className="font-medium text-[#1F4687]">
            Total exibido: {pacientes.length} {pacientes.length === 1 ? 'paciente' : 'pacientes'}
          </div>
        </div>
      </div>
    </div>
  );
};
