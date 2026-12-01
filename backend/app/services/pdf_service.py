import io
import os
import html
from datetime import datetime
from typing import Dict, Any, Optional

from reportlab.lib.pagesizes import A4
from reportlab.lib.units import cm
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
    KeepTogether,
    HRFlowable,
    Image,
)
from reportlab.pdfgen import canvas


MESES_PT = [
    "janeiro", "fevereiro", "março", "abril", "maio", "junho",
    "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"
]


class NumberedCanvas(canvas.Canvas):
    """Canvas com contagem total de páginas (Página X de Y) e rodapé confidencial."""
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self._saved_page_states = []

    def showPage(self):
        self._saved_page_states.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        num_pages = len(self._saved_page_states)
        for state in self._saved_page_states:
            self.__dict__.update(state)
            self.draw_page_decorations(num_pages)
            super().showPage()
        super().save()

    def draw_page_decorations(self, page_count: int):
        self.saveState()
        self.setFont("Helvetica", 8)
        self.setFillColor(colors.HexColor("#64748b"))

        # Rodapé
        footer_text = f"Página {self._pageNumber} de {page_count}"
        self.drawRightString(A4[0] - 2 * cm, 1.2 * cm, footer_text)
        self.drawString(
            2 * cm,
            1.2 * cm,
            "Documento confidencial — Protegido por sigilo clínico (LGPD)"
        )
        self.setStrokeColor(colors.HexColor("#cbd5e1"))
        self.setLineWidth(0.5)
        self.line(2 * cm, 1.5 * cm, A4[0] - 2 * cm, 1.5 * cm)
        self.restoreState()


def _formatar_data_extenso(dt_str: Optional[str]) -> str:
    if not dt_str:
        return ""
    try:
        if "T" in dt_str:
            dt = datetime.fromisoformat(dt_str)
        else:
            dt = datetime.strptime(dt_str[:10], "%Y-%m-%d")
        return f"{dt.day:02d} de {MESES_PT[dt.month - 1]} de {dt.year}"
    except Exception:
        return dt_str


def _formatar_data_curta(dt_str: Optional[str]) -> str:
    if not dt_str:
        return ""
    try:
        if "T" in dt_str:
            dt = datetime.fromisoformat(dt_str)
        else:
            dt = datetime.strptime(dt_str[:10], "%Y-%m-%d")
        return dt.strftime("%d/%m/%Y")
    except Exception:
        return dt_str


def _escape(text: Optional[str]) -> str:
    if not text:
        return ""
    return html.escape(text).replace("\n", "<br/>")


def gerar_pdf_parecer(dados_fotografia: Dict[str, Any]) -> bytes:
    """
    Gera o PDF padronizado do Parecer Conclusivo a partir da fotografia da emissão.
    Retorna os bytes binários do documento gerado.
    """
    buffer = io.BytesIO()

    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        leftMargin=2 * cm,
        rightMargin=2 * cm,
        topMargin=2 * cm,
        bottomMargin=2.2 * cm,
    )

    styles = getSampleStyleSheet()

    # Custom styles
    style_title = ParagraphStyle(
        "DocTitle",
        parent=styles["Heading1"],
        fontName="Helvetica-Bold",
        fontSize=15,
        leading=18,
        textColor=colors.HexColor("#0f172a"),
        alignment=1,  # Centralizado
        spaceAfter=4,
    )

    style_clinic_name = ParagraphStyle(
        "ClinicName",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=13,
        leading=16,
        textColor=colors.HexColor("#0f172a"),
        spaceAfter=2,
    )

    style_clinic_sub = ParagraphStyle(
        "ClinicSub",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=8.5,
        leading=11,
        textColor=colors.HexColor("#475569"),
    )

    style_section_title = ParagraphStyle(
        "SectionTitle",
        parent=styles["Heading2"],
        fontName="Helvetica-Bold",
        fontSize=10.5,
        leading=14,
        textColor=colors.HexColor("#1e293b"),
        spaceBefore=10,
        spaceAfter=4,
    )

    style_body = ParagraphStyle(
        "BodyDark",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=9,
        leading=13,
        textColor=colors.HexColor("#334155"),
        spaceAfter=4,
    )

    style_field_label = ParagraphStyle(
        "FieldLabel",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=8.5,
        leading=11,
        textColor=colors.HexColor("#475569"),
    )

    style_field_val = ParagraphStyle(
        "FieldVal",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=8.5,
        leading=11,
        textColor=colors.HexColor("#0f172a"),
    )

    style_field_val_bold = ParagraphStyle(
        "FieldValBold",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=9.5,
        leading=12,
        textColor=colors.HexColor("#0f172a"),
    )

    elements = []

    clinica = dados_fotografia.get("clinica") or {}
    paciente = dados_fotografia.get("paciente") or {}
    documento = dados_fotografia.get("documento") or {}
    autenticacao = dados_fotografia.get("autenticacao") or {}

    # 1. Cabeçalho Oficial ou Neutro
    if clinica.get("nome") or clinica.get("cnes"):
        header_data = []
        col_widths = []
        logo_path = clinica.get("logotipo")
        has_logo = logo_path and os.path.exists(logo_path)

        clinic_info = []
        if clinica.get("nome"):
            clinic_info.append(Paragraph(_escape(clinica["nome"]), style_clinic_name))
        if clinica.get("endereco"):
            clinic_info.append(Paragraph(_escape(clinica["endereco"]), style_clinic_sub))
        if clinica.get("cnes"):
            clinic_info.append(Paragraph(f"<b>CNES:</b> {_escape(str(clinica['cnes']))}", style_clinic_sub))

        if has_logo:
            col_widths = [2.5 * cm, A4[0] - 4 * cm - 2.5 * cm]
            header_data = [[
                Image(logo_path, width=2.2 * cm, height=2.2 * cm),
                clinic_info
            ]]
        else:
            col_widths = [A4[0] - 4 * cm]
            header_data = [[clinic_info]]

        header_table = Table(header_data, colWidths=col_widths)
        header_table.setStyle(TableStyle([
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
            ('LEFTPADDING', (0, 0), (-1, -1), 0),
            ('RIGHTPADDING', (0, 0), (-1, -1), 0),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
            ('TOPPADDING', (0, 0), (-1, -1), 0),
        ]))
        elements.append(header_table)
        elements.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor("#cbd5e1"), spaceAfter=10))

    elements.append(Paragraph("PARECER CONCLUSIVO", style_title))
    sub_parts = []
    if documento.get("tipo_finalidade"):
        sub_parts.append(f"Tipo: {_escape(documento['tipo_finalidade'])}")
    if documento.get("finalidade"):
        sub_parts.append(f"Finalidade: {_escape(documento['finalidade'])}")
    if documento.get("unidade_saude_referencia"):
        sub_parts.append(f"Unidade de Saúde (Origem/Destino): {_escape(documento['unidade_saude_referencia'])}")

    if sub_parts:
        style_sub = ParagraphStyle(
            "FinalidadeSub",
            parent=styles["Normal"],
            fontName="Helvetica-Oblique",
            fontSize=9,
            leading=12,
            textColor=colors.HexColor("#64748b"),
            alignment=1,
            spaceAfter=10,
        )
        elements.append(Paragraph("<br/>".join(sub_parts), style_sub))
    else:
        elements.append(Spacer(1, 8))

    # 2. Dados de Identificação
    elements.append(Paragraph("I. IDENTIFICAÇÃO DO PACIENTE", style_section_title))

    nasc_fmt = _formatar_data_curta(paciente.get("data_nascimento"))
    idade_fmt = paciente.get("idade_na_emissao", "")
    nasc_idade_str = f"{nasc_fmt} ({idade_fmt})" if idade_fmt else nasc_fmt

    # Lista de responsáveis formatada
    resps = paciente.get("responsaveis") or []
    resps_str = ", ".join([
        f"{r.get('nome_completo')} ({r.get('parentesco', 'Responsável')})"
        for r in resps
    ]) if resps else "Não informado"

    escola_serie = []
    if documento.get("serie"):
        escola_serie.append(f"<b>Série/Ano:</b> {_escape(documento['serie'])}")
    if documento.get("escola"):
        escola_serie.append(f"<b>Instituição/Escola:</b> {_escape(documento['escola'])}")
    escola_serie_str = "<br/>".join(escola_serie) if escola_serie else "Não informada"

    docs_pac = []
    if paciente.get("cpf"):
        docs_pac.append(f"<b>CPF:</b> {_escape(paciente['cpf'])}")
    if paciente.get("cns"):
        docs_pac.append(f"<b>CNS:</b> {_escape(paciente['cns'])}")
    docs_pac_str = " | ".join(docs_pac)

    ident_table_data = [
        [
            Paragraph("Nome Completo:", style_field_label),
            Paragraph(_escape(paciente.get("nome_completo")), style_field_val),
            Paragraph("Sexo:", style_field_label),
            Paragraph(_escape(paciente.get("sexo", "Não informado")), style_field_val),
        ],
        [
            Paragraph("Nascimento (Idade):", style_field_label),
            Paragraph(_escape(nasc_idade_str), style_field_val),
            Paragraph("Escolaridade:", style_field_label),
            Paragraph(escola_serie_str, style_field_val),
        ],
        [
            Paragraph("Responsáveis:", style_field_label),
            Paragraph(_escape(resps_str), style_field_val),
            Paragraph("", style_field_label),
            Paragraph("", style_field_val),
        ]
    ]

    table_styles = [
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ('LEFTPADDING', (0, 0), (-1, -1), 4),
        ('RIGHTPADDING', (0, 0), (-1, -1), 4),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 3),
        ('TOPPADDING', (0, 0), (-1, -1), 3),
        ('BACKGROUND', (0, 0), (-1, -1), colors.HexColor("#f8fafc")),
        ('BOX', (0, 0), (-1, -1), 0.5, colors.HexColor("#e2e8f0")),
        ('INNERGRID', (0, 0), (-1, -1), 0.5, colors.HexColor("#f1f5f9")),
        ('SPAN', (1, 2), (3, 2)),  # Responsáveis ocupa as colunas restantes
    ]

    if docs_pac_str:
        ident_table_data.append([
            Paragraph("Documentos:", style_field_label),
            Paragraph(docs_pac_str, style_field_val),
            Paragraph("", style_field_label),
            Paragraph("", style_field_val),
        ])
        table_styles.append(('SPAN', (1, 3), (3, 3)))

    w_col = (A4[0] - 4 * cm)
    ident_table = Table(
        ident_table_data,
        colWidths=[3.2 * cm, w_col * 0.45 - 3.2 * cm, 2.5 * cm, w_col * 0.55 - 2.5 * cm]
    )
    ident_table.setStyle(TableStyle(table_styles))
    elements.append(ident_table)
    elements.append(Spacer(1, 8))

    # 3. Seções Clínicas (ou Legado)
    corpo_legado = documento.get("corpo_texto") or dados_fotografia.get("corpo_texto")
    if corpo_legado:
        elements.append(Paragraph("II. CONTEÚDO DO PARECER CLÍNICO", style_section_title))
        elements.append(Paragraph(_escape(corpo_legado), style_body))
    else:
        # 1. História Clínica e do Desenvolvimento
        if documento.get("historico_desenvolvimento"):
            elements.append(Paragraph("II. HISTÓRIA CLÍNICA E DO DESENVOLVIMENTO", style_section_title))
            elements.append(Paragraph(_escape(documento["historico_desenvolvimento"]), style_body))

        # 2. Exame do Estado Mental Infantil
        if documento.get("exame_estado_mental"):
            elements.append(Paragraph("III. EXAME DO ESTADO MENTAL INFANTIL", style_section_title))
            elements.append(Paragraph(_escape(documento["exame_estado_mental"]), style_body))

        # 3. Hipótese Diagnóstica
        if documento.get("hipotese_diagnostica"):
            elements.append(Paragraph("IV. HIPÓTESE DIAGNÓSTICA", style_section_title))
            elements.append(Paragraph(_escape(documento["hipotese_diagnostica"]), style_body))

            # Exibir código CID apenas quando autorizado
            if documento.get("cid_codigo"):
                cid_class = documento.get("cid_classificacao", "CID")
                cid_code = documento.get("cid_codigo")
                cid_text = f"<b>Classificação Diagnóstica:</b> {html.escape(cid_class)} - {html.escape(cid_code)}"
                elements.append(Spacer(1, 2))
                elements.append(Paragraph(cid_text, style_body))

        # 4. Conduta e Recomendações
        if documento.get("conduta_recomendacoes"):
            elements.append(Paragraph("V. CONDUTA E RECOMENDAÇÕES", style_section_title))
            elements.append(Paragraph(_escape(documento["conduta_recomendacoes"]), style_body))

    # 4. Encerramento e Autenticação Profissional
    elements.append(Spacer(1, 14))

    local = autenticacao.get("local_emissao", "São Paulo - SP")
    data_emissao_iso = autenticacao.get("data_emissao") or datetime.utcnow().isoformat()
    data_extenso = _formatar_data_extenso(data_emissao_iso)
    fecho_str = f"{local}, {data_extenso}."

    style_fecho = ParagraphStyle(
        "FechoDoc",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=9,
        leading=12,
        textColor=colors.HexColor("#1e293b"),
        alignment=2,  # Alinhado à direita
        spaceAfter=25,
    )

    style_assinatura_line = ParagraphStyle(
        "AssinaturaLine",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=8.5,
        leading=12,
        textColor=colors.HexColor("#0f172a"),
        alignment=1,  # Centralizado
    )

    style_assinatura_sub = ParagraphStyle(
        "AssinaturaSub",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=8,
        leading=11,
        textColor=colors.HexColor("#475569"),
        alignment=1,
    )

    prof_nome = autenticacao.get("nome_profissional", "Profissional Responsável")
    prof_reg = autenticacao.get("registro_profissional", "")

    reg_parts = []
    if prof_reg:
        reg_parts.append(prof_reg)
    if autenticacao.get("crm"):
        reg_parts.append(f"CRM: {autenticacao['crm']}")
    if autenticacao.get("rqe"):
        reg_parts.append(f"RQE: {autenticacao['rqe']}")
    reg_str = " | ".join(reg_parts)

    auth_elements = [
        Paragraph(_escape(fecho_str), style_fecho),
        Spacer(1, 20),
        # Linha para assinatura / carimbo
        Table([[""]], colWidths=[8 * cm], rowHeights=[1], style=[
            ('LINEABOVE', (0, 0), (-1, -1), 0.75, colors.HexColor("#475569")),
            ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
        ]),
        Spacer(1, 4),
        Paragraph(f"<b>{_escape(prof_nome)}</b>", style_assinatura_line),
        Paragraph(_escape(reg_str), style_assinatura_sub),
        Spacer(1, 4),
        Paragraph("Espaço para assinatura e carimbo profissional", ParagraphStyle(
            "AvisoAssinatura", parent=style_assinatura_sub, fontName="Helvetica-Oblique", fontSize=7.5
        ))
    ]

    elements.append(KeepTogether(auth_elements))

    # Construção do documento com NumberedCanvas
    doc.build(elements, canvasmaker=NumberedCanvas)

    pdf_bytes = buffer.getvalue()
    buffer.close()
    return pdf_bytes
