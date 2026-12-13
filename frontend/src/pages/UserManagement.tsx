import React, { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '../api/client';
import type { User, UserRole } from '../context/AuthContext';
import { useAccessibility } from '../hooks/useAccessibility';
import { useIsCompactViewport } from '../hooks/useIsCompactViewport';
import { AppLayout } from '../components/layout/AppLayout';
import { Panel } from '../components/ui/Panel';
import { Button, ButtonGroup } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { maskCNS, maskCBO } from '../utils/masks';
import { 
  UserPlus, 
  Search, 
  Edit3, 
  KeyRound, 
  UserCheck, 
  UserX, 
  AlertCircle, 
  CheckCircle2 
} from 'lucide-react';

export interface UserManagementProps {
  onNavigate?: (section: string) => void;
}

export const UserManagement: React.FC<UserManagementProps> = ({ onNavigate }) => {
  const { preferences } = useAccessibility();
  const isCompactViewport = useIsCompactViewport(1023);
  const useReflowCards = preferences.fontScale >= 200 || isCompactViewport;
  const isSingleColForm = preferences.fontScale >= 200 || isCompactViewport;
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Modais
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isResetOpen, setIsResetOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);

  // Formulário de Criação
  const [createNome, setCreateNome] = useState('');
  const [createEmail, setCreateEmail] = useState('');
  const [createRole, setCreateRole] = useState<UserRole | ''>('');
  const [createSenha, setCreateSenha] = useState('');
  const [createCns, setCreateCns] = useState('');
  const [createCbo, setCreateCbo] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Formulário de Edição
  const [editNome, setEditNome] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editRole, setEditRole] = useState<UserRole>('Secretária');
  const [editStatus, setEditStatus] = useState<boolean>(true);
  const [editCns, setEditCns] = useState('');
  const [editCbo, setEditCbo] = useState('');

  // Formulário de Reset de Senha
  const [novaSenha, setNovaSenha] = useState('');

  const fetchUsers = useCallback(async () => {
    setIsLoading(true);
    try {
      const endpoint = searchTerm ? `/users?search=${encodeURIComponent(searchTerm)}` : '/users';
      const data = await apiRequest<User[]>(endpoint);
      setUsers(data);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setFeedback({ type: 'error', message: err.message });
      }
    } finally {
      setIsLoading(false);
    }
  }, [searchTerm]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  // Abertura do modal de criação
  const handleOpenCreate = () => {
    setCreateNome('');
    setCreateEmail('');
    setCreateRole('');
    setCreateSenha('');
    setCreateCns('');
    setCreateCbo('');
    setFeedback(null);
    setIsCreateOpen(true);
  };

  // Submissão do cadastro
  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createRole) return;

    setIsSubmitting(true);
    try {
      await apiRequest<User>('/users', {
        method: 'POST',
        body: JSON.stringify({
          nome: createNome.trim(),
          email: createEmail.trim(),
          role: createRole,
          senha: createSenha,
          cns: createCns.trim() || null,
          cbo: createCbo.trim() || null,
        }),
      });
      setFeedback({ type: 'success', message: `Usuário ${createNome} cadastrado com sucesso!` });
      setIsCreateOpen(false);
      fetchUsers();
    } catch (err: unknown) {
      if (err instanceof Error) {
        setFeedback({ type: 'error', message: err.message });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Abertura do modal de edição
  const handleOpenEdit = (user: User) => {
    setSelectedUser(user);
    setEditNome(user.nome);
    setEditEmail(user.email);
    setEditRole(user.role);
    setEditStatus(user.status);
    setEditCns(maskCNS(user.cns || ''));
    setEditCbo(maskCBO(user.cbo || ''));
    setFeedback(null);
    setIsEditOpen(true);
  };

  // Submissão da edição
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) return;

    setIsSubmitting(true);
    try {
      await apiRequest<User>(`/users/${selectedUser.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          nome: editNome.trim(),
          email: editEmail.trim(),
          role: editRole,
          status: editStatus,
          cns: editCns.trim() || null,
          cbo: editCbo.trim() || null,
        }),
      });
      setFeedback({ type: 'success', message: 'Dados do usuário atualizados com sucesso.' });
      setIsEditOpen(false);
      fetchUsers();
    } catch (err: unknown) {
      if (err instanceof Error) {
        setFeedback({ type: 'error', message: err.message });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Abertura do modal de reset de senha
  const handleOpenReset = (user: User) => {
    setSelectedUser(user);
    setNovaSenha('');
    setFeedback(null);
    setIsResetOpen(true);
  };

  // Submissão do reset de senha
  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser || !novaSenha) return;

    setIsSubmitting(true);
    try {
      await apiRequest<{ message: string }>(`/users/${selectedUser.id}/reset-password`, {
        method: 'POST',
        body: JSON.stringify({ nova_senha: novaSenha }),
      });
      setFeedback({ type: 'success', message: `Senha de ${selectedUser.nome} redefinida com sucesso.` });
      setIsResetOpen(false);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setFeedback({ type: 'error', message: err.message });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Alternar situação ativo / inativo (Soft Delete)
  const handleToggleStatus = async (user: User) => {
    const newStatus = !user.status;
    const actionLabel = newStatus ? 'reativar' : 'inativar';
    if (!confirm(`Deseja realmente ${actionLabel} a conta de ${user.nome}?`)) {
      return;
    }

    try {
      await apiRequest<User>(`/users/${user.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: newStatus }),
      });
      setFeedback({
        type: 'success',
        message: `Conta de ${user.nome} ${newStatus ? 'reativada' : 'inativada'} com sucesso.`
      });
      fetchUsers();
    } catch (err: unknown) {
      if (err instanceof Error) {
        setFeedback({ type: 'error', message: err.message });
      }
    }
  };

  const getRoleVariant = (role: UserRole) => {
    switch (role) {
      case 'Secretária': return 'secretaria';
      case 'Doutora': return 'doutora';
      case 'Administração': return 'administracao';
    }
  };

  const renderUserActions = (u: User, stacked: boolean = false) => {
    const buttons = (
      <>
        <Button
          variant="outline"
          size="sm"
          onClick={() => handleOpenEdit(u)}
          title="Editar dados"
          aria-label={`Editar dados de ${u.nome}`}
          className={stacked ? 'w-full justify-center' : ''}
        >
          <Edit3 className="w-3.5 h-3.5 mr-1 shrink-0" aria-hidden="true" />
          <span>Editar</span>
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => handleOpenReset(u)}
          title="Redefinir senha"
          aria-label={`Redefinir senha de ${u.nome}`}
          className={stacked ? 'w-full justify-center' : ''}
        >
          <KeyRound className="w-3.5 h-3.5 mr-1 shrink-0" aria-hidden="true" />
          <span>Senha</span>
        </Button>
        <Button
          variant={u.status ? 'danger' : 'secondary'}
          size="sm"
          onClick={() => handleToggleStatus(u)}
          title={u.status ? 'Inativar usuário' : 'Reativar usuário'}
          aria-label={`${u.status ? 'Inativar' : 'Reativar'} conta de ${u.nome}`}
          className={stacked ? 'w-full justify-center' : ''}
        >
          {u.status ? (
            <>
              <UserX className="w-3.5 h-3.5 mr-1 shrink-0" aria-hidden="true" />
              <span>Inativar</span>
            </>
          ) : (
            <>
              <UserCheck className="w-3.5 h-3.5 mr-1 shrink-0" aria-hidden="true" />
              <span>Reativar</span>
            </>
          )}
        </Button>
      </>
    );

    if (stacked) {
      return (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 w-full">
          {buttons}
        </div>
      );
    }

    return <ButtonGroup>{buttons}</ButtonGroup>;
  };

  return (
    <AppLayout
      breadcrumbs={['Usuários', 'Lista']}
      title="Contas de Acesso"
      activeSection="usuarios"
      onNavigate={onNavigate}
      topbarActions={
        <div className="flex items-center space-x-3">
          <Button variant="primary" onClick={handleOpenCreate}>
            <UserPlus className="w-4 h-4 mr-2" />
            Novo usuário
          </Button>
        </div>
      }
    >
      <div className="space-y-6 max-w-6xl mx-auto">
        {/* Banner de Feedback */}
        {feedback && (
          <div
            role={feedback.type === 'error' ? 'alert' : 'status'}
            aria-live={feedback.type === 'error' ? 'assertive' : 'polite'}
            aria-atomic="true"
            className={`p-4 rounded-lg border flex items-center justify-between gap-3 animate-fadeIn ${
              feedback.type === 'success'
                ? 'a11y-alert-success bg-[#D5EBE3] border-[#9CCBB9] text-[#1F5E4B]'
                : 'a11y-alert-error bg-[#EBDCDC] border-[#CDA5A5] text-[#7A2E2E]'
            }`}
          >
            <div className="flex items-center space-x-2.5 min-w-0">
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-5 h-5 flex-shrink-0" aria-hidden="true" />
              ) : (
                <AlertCircle className="w-5 h-5 flex-shrink-0" aria-hidden="true" />
              )}
              <span className="text-[14px] font-medium">{feedback.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              aria-label="Fechar mensagem de aviso"
              className="text-xs font-semibold hover:underline px-2 py-1 shrink-0 cursor-pointer"
            >
              Fechar
            </button>
          </div>
        )}

        {/* Painel da Tabela */}
        <Panel
          title="Funcionários e Profissionais Cadastrados"
          headerActions={
            <div className="flex items-center space-x-2">
              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-[#465A78] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                <input
                  type="text"
                  aria-label="Buscar usuário por nome ou e-mail"
                  placeholder="Buscar por nome ou e-mail…"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full min-h-[36px] py-1.5 pl-9 pr-3 text-[13px] bg-[#F1F5FB] border border-[#A9BDD8] rounded-md text-[#1B2A41]"
                />
              </div>
            </div>
          }
        >
          {isLoading ? (
            <div role="status" aria-live="polite" className="py-12 flex flex-col items-center justify-center text-[#465A78]">
              <div className="w-8 h-8 border-3 border-[#2B5FAE] border-t-transparent rounded-full animate-spin mb-3" aria-hidden="true"></div>
              <span className="text-[14px]">Carregando usuários…</span>
            </div>
          ) : users.length === 0 ? (
            <div className="py-12 text-center text-[#465A78]">
              <p className="text-[15px] font-medium">Nenhum usuário encontrado.</p>
              <p className="text-[13px] mt-1 text-[#465A78]">
                Utilize o botão <span className="font-semibold text-[#1F4687]">Novo usuário</span> para cadastrar o primeiro acesso.
              </p>
            </div>
          ) : useReflowCards ? (
            <ul
              aria-label="Lista de funcionários e profissionais cadastrados"
              className="divide-y divide-[#C5D3E6] rounded-lg border border-[#C5D3E6] overflow-hidden"
            >
              {users.map((u, index) => {
                const isEven = index % 2 === 0;
                return (
                  <li
                    key={u.id}
                    className={`p-4 space-y-3 ${
                      isEven ? 'bg-[#F7F9FC]' : 'bg-[#EEF3FA]'
                    } ${!u.status ? 'opacity-80' : ''}`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-semibold text-[16px] text-[#1B2A41] break-words">
                          {u.nome}
                        </div>
                        <div className="text-[13px] text-[#465A78] break-all">
                          {u.email}
                        </div>
                        {(u.cbo || u.cns) && (
                          <div className="text-[12px] text-[#465A78] mt-0.5">
                            {u.cbo ? `CBO: ${u.cbo}` : ''}
                            {u.cbo && u.cns ? ' · ' : ''}
                            {u.cns ? `CNS: ${u.cns}` : ''}
                          </div>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Badge variant={getRoleVariant(u.role)}>{u.role}</Badge>
                        <Badge variant={u.status ? 'ativo' : 'inativo'}>
                          {u.status ? 'Ativo' : 'Inativo'}
                        </Badge>
                      </div>
                    </div>
                    <div className="pt-2 border-t border-[#C5D3E6]/70">
                      {renderUserActions(u, true)}
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-[#C5D3E6]" tabIndex={0} role="region" aria-label="Tabela de contas de acesso">
              <table className="w-full text-left border-collapse">
                <caption className="sr-only">
                  Lista de funcionários e profissionais cadastrados
                </caption>
                <thead>
                  <tr className="bg-[#DDE8F6] text-[#1F4687] text-[13px] font-semibold tracking-[0.02em] border-b border-[#C5D3E6]">
                    <th scope="col" className="py-3.5 px-4">Nome</th>
                    <th scope="col" className="py-3.5 px-4">E-mail</th>
                    <th scope="col" className="py-3.5 px-4">Perfil</th>
                    <th scope="col" className="py-3.5 px-4">Situação</th>
                    <th scope="col" className="py-3.5 px-4 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#C5D3E6]/60 text-[14px]">
                  {users.map((u, index) => {
                    const isEven = index % 2 === 0;
                    return (
                      <tr
                        key={u.id}
                        className={`transition-colors ${
                          isEven ? 'bg-[#F7F9FC]' : 'bg-[#EEF3FA]'
                        } hover:bg-[#D6E4F7]/40 ${!u.status ? 'opacity-70' : ''}`}
                      >
                        <td className="py-3 px-4 font-medium text-[#1B2A41]">
                          <div>{u.nome}</div>
                          {(u.cbo || u.cns) && (
                            <div className="text-[11px] font-normal text-[#465A78] mt-0.5">
                              {u.cbo ? `CBO: ${u.cbo}` : ''}
                              {u.cbo && u.cns ? ' · ' : ''}
                              {u.cns ? `CNS: ${u.cns}` : ''}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4 text-[#465A78] break-all">
                          {u.email}
                        </td>
                        <td className="py-3 px-4">
                          <Badge variant={getRoleVariant(u.role)}>
                            {u.role}
                          </Badge>
                        </td>
                        <td className="py-3 px-4">
                          <Badge variant={u.status ? 'ativo' : 'inativo'}>
                            {u.status ? 'Ativo' : 'Inativo'}
                          </Badge>
                        </td>
                        <td className="py-3 px-4 text-right">
                          {renderUserActions(u)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <div className="mt-4 text-[12px] text-[#465A78] flex items-center justify-between">
            <span>Total de registros: {users.length}</span>
            <span>A exclusão lógica preserva o histórico de sessões e registros clínicos vinculados.</span>
          </div>
        </Panel>
      </div>

      {/* Modal: Novo Usuário */}
      <Modal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="Cadastrar Novo Usuário"
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4" autoComplete="off">
          <p className="text-[12px] text-[#465A78]">
            Campos marcados com <span className="font-bold text-[#7A2E2E]">*</span> são obrigatórios.
          </p>
          <Input
            label="Nome completo"
            required
            placeholder="ex: Mariana Souza"
            value={createNome}
            onChange={(e) => setCreateNome(e.target.value)}
            autoComplete="off"
          />

          <div>
            <Input
              label="E-mail de acesso"
              type="email"
              required
              placeholder="ex: nome@gmail.com"
              value={createEmail}
              onChange={(e) => setCreateEmail(e.target.value)}
              autoComplete="off"
            />
            <p className="text-[12px] text-[#465A78] mt-1">
              Exemplo de estrutura de e-mail: nome@gmail.com
            </p>
          </div>

          <Select
            label="Perfil do usuário"
            required
            value={createRole}
            onChange={(e) => setCreateRole(e.target.value as UserRole)}
          >
            <option value="" disabled>
              Selecione o perfil…
            </option>
            <option value="Secretária">Secretária</option>
            <option value="Doutora">Doutora</option>
            <option value="Administração">Administração</option>
          </Select>

          <div>
            <Input
              label="Senha provisória inicial"
              type="password"
              required
              placeholder="Mínimo de 6 caracteres"
              value={createSenha}
              onChange={(e) => setCreateSenha(e.target.value)}
              autoComplete="new-password"
            />
            <p className="text-[12px] text-[#465A78] mt-1">
              A senha deve conter no mínimo 6 caracteres.
            </p>
          </div>

          <div className={`grid grid-cols-1 ${isSingleColForm ? '' : 'sm:grid-cols-2'} gap-3 pt-1 border-t border-[#D3DEEE]`}>
            <div>
              <Input
                label="CNS do profissional (opcional)"
                placeholder="000 0000 0000 0000"
                value={createCns}
                maxLength={18}
                onChange={(e) => setCreateCns(maskCNS(e.target.value))}
              />
              <p className="text-[12px] text-[#465A78] mt-1">15 dígitos numéricos (ex: 000 0000 0000 0000).</p>
            </div>
            <div>
              <Input
                label="CBO (opcional)"
                placeholder="Ex: 223810"
                value={createCbo}
                maxLength={6}
                onChange={(e) => setCreateCbo(maskCBO(e.target.value))}
              />
              <p className="text-[12px] text-[#465A78] mt-1">6 dígitos numéricos (ex: 223810).</p>
            </div>
          </div>

          <div className="pt-4 flex justify-end">
            <ButtonGroup>
              <Button
                type="submit"
                variant="primary"
                disabled={!createRole || !createNome || !createEmail || !createSenha || isSubmitting}
                isLoading={isSubmitting}
                loadingText="Salvando…"
              >
                Salvar usuário
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsCreateOpen(false)}
                disabled={isSubmitting}
              >
                Cancelar
              </Button>
            </ButtonGroup>
          </div>
        </form>
      </Modal>

      {/* Modal: Editar Usuário */}
      <Modal
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        title={`Editar Usuário: ${selectedUser?.nome || ''}`}
      >
        <form onSubmit={handleEditSubmit} className="space-y-4">
          <Input
            label="Nome completo"
            required
            value={editNome}
            onChange={(e) => setEditNome(e.target.value)}
          />

          <Input
            label="E-mail de acesso"
            type="email"
            required
            value={editEmail}
            onChange={(e) => setEditEmail(e.target.value)}
          />

          <Select
            label="Perfil do usuário"
            required
            value={editRole}
            onChange={(e) => setEditRole(e.target.value as UserRole)}
          >
            <option value="Secretária">Secretária</option>
            <option value="Doutora">Doutora</option>
            <option value="Administração">Administração</option>
          </Select>

          <Select
            label="Situação da conta"
            required
            value={editStatus ? 'ativo' : 'inativo'}
            onChange={(e) => setEditStatus(e.target.value === 'ativo')}
          >
            <option value="ativo">Ativo</option>
            <option value="inativo">Inativo</option>
          </Select>

          <div className={`grid grid-cols-1 ${isSingleColForm ? '' : 'sm:grid-cols-2'} gap-3 pt-1 border-t border-[#D3DEEE]`}>
            <div>
              <Input
                label="CNS do profissional (opcional)"
                placeholder="000 0000 0000 0000"
                value={editCns}
                maxLength={18}
                onChange={(e) => setEditCns(maskCNS(e.target.value))}
              />
              <p className="text-[12px] text-[#465A78] mt-1">15 dígitos numéricos.</p>
            </div>
            <div>
              <Input
                label="CBO (opcional)"
                placeholder="Ex: 223810"
                value={editCbo}
                maxLength={6}
                onChange={(e) => setEditCbo(maskCBO(e.target.value))}
              />
              <p className="text-[12px] text-[#465A78] mt-1">6 dígitos numéricos.</p>
            </div>
          </div>

          <div className="pt-4 flex justify-end">
            <ButtonGroup>
              <Button
                type="submit"
                variant="primary"
                isLoading={isSubmitting}
                loadingText="Salvando…"
              >
                Salvar alterações
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsEditOpen(false)}
                disabled={isSubmitting}
              >
                Cancelar
              </Button>
            </ButtonGroup>
          </div>
        </form>
      </Modal>

      {/* Modal: Redefinir Senha */}
      <Modal
        isOpen={isResetOpen}
        onClose={() => setIsResetOpen(false)}
        title={`Redefinir Senha: ${selectedUser?.nome || ''}`}
      >
        <form onSubmit={handleResetSubmit} className="space-y-4">
          <p className="text-[13px] text-[#465A78]">
            Informe uma nova senha para a conta de{' '}
            <strong className="text-[#1B2A41]">{selectedUser?.email}</strong>.
          </p>

          <div>
            <Input
              label="Nova senha"
              type="password"
              required
              placeholder="Informe a nova senha"
              value={novaSenha}
              onChange={(e) => setNovaSenha(e.target.value)}
            />
            <p className="text-[12px] text-[#465A78] mt-1">
              A senha deve conter no mínimo 6 caracteres.
            </p>
          </div>

          <div className="pt-4 flex justify-end">
            <ButtonGroup>
              <Button
                type="submit"
                variant="primary"
                disabled={!novaSenha || novaSenha.length < 6 || isSubmitting}
                isLoading={isSubmitting}
                loadingText="Atualizando…"
              >
                Confirmar nova senha
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsResetOpen(false)}
                disabled={isSubmitting}
              >
                Cancelar
              </Button>
            </ButtonGroup>
          </div>
        </form>
      </Modal>
    </AppLayout>
  );
};
