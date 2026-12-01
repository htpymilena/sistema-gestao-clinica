import html
import re
import uuid
from datetime import datetime
from typing import Any, Dict, List, Optional

from app.core.validators import (
    clean_digits,
    validate_cbo,
    validate_cnes,
    validate_cns,
    validate_cpf,
)


_SEX_TO_FHIR_GENDER = {
    "masculino": "male",
    "feminino": "female",
    "outro": "other",
}


def _to_fhir_datetime(dt_str: Optional[str]) -> str:
    """Converte string ISO para data/hora FHIR R4 com fuso horário de Brasília (-03:00)."""
    if not dt_str:
        return datetime.now().strftime("%Y-%m-%dT%H:%M:%S-03:00")
    s = str(dt_str).strip()
    if re.search(r"(Z|[+-]\d{2}:\d{2})$", s):
        return s
    if "T" not in s:
        return f"{s[:10]}T00:00:00-03:00"
    # Remove microssegundos para compatibilidade estrita com validadores FHIR
    base = s.split(".")[0]
    return f"{base}-03:00"


def _xhtml_div(text: str) -> str:
    escaped = html.escape(text).replace("\n", "<br/>")
    return f'<div xmlns="http://www.w3.org/1999/xhtml">{escaped}</div>'


def _build_section(
    title: str,
    code_system: str,
    code: str,
    display: str,
    text: str,
    entries: Optional[List[Dict[str, str]]] = None,
) -> Dict[str, Any]:
    sec: Dict[str, Any] = {
        "title": title,
        "code": {
            "coding": [
                {
                    "system": code_system,
                    "code": code,
                    "display": display,
                }
            ]
        },
        "text": {
            "status": "generated",
            "div": _xhtml_div(text),
        },
    }
    if entries:
        sec["entry"] = entries
    return sec


def gerar_bundle_fhir_parecer(parecer_id: str, dados_fotografia: Dict[str, Any]) -> Dict[str, Any]:
    """
    Converte a fotografia imutável de um Parecer Conclusivo emitido
    em um documento HL7 FHIR R4 (Bundle type=document) alinhado aos perfis RNDS aplicáveis.
    """
    base_uuid = uuid.UUID(str(parecer_id))
    comp_uuid = str(uuid.uuid5(base_uuid, "composition"))
    patient_uuid = str(uuid.uuid5(base_uuid, "patient"))
    practitioner_uuid = str(uuid.uuid5(base_uuid, "practitioner"))
    org_uuid = str(uuid.uuid5(base_uuid, "organization"))
    condition_uuid = str(uuid.uuid5(base_uuid, "condition"))

    clinica = dados_fotografia.get("clinica") or {}
    paciente = dados_fotografia.get("paciente") or {}
    documento = dados_fotografia.get("documento") or {}
    autenticacao = dados_fotografia.get("autenticacao") or {}

    data_emissao_fhir = _to_fhir_datetime(autenticacao.get("data_emissao"))

    # 1. Organization (Estabelecimento de Saúde - quando nome ou CNES informados)
    has_org = bool(clinica.get("nome") or clinica.get("cnes"))
    org_resource: Optional[Dict[str, Any]] = None
    if has_org:
        org_identifiers = []
        if clinica.get("cnes"):
            org_identifiers.append({
                "system": "https://rnds-fhir.saude.gov.br/NamingSystem/cnes",
                "value": clean_digits(clinica["cnes"]),
            })
        org_resource = {
            "resourceType": "Organization",
            "id": org_uuid,
            "meta": {
                "profile": [
                    "http://www.saude.gov.br/fhir/r4/StructureDefinition/BREstabelecimentoSaude-1.0"
                ]
            },
            "name": clinica.get("nome") or "Estabelecimento de Saúde",
        }
        if org_identifiers:
            org_resource["identifier"] = org_identifiers
        if clinica.get("endereco"):
            org_resource["address"] = [{"text": clinica["endereco"]}]

    # 2. Patient (BRIndividuo-1.0)
    patient_identifiers: List[Dict[str, Any]] = []
    if paciente.get("id"):
        patient_identifiers.append({
            "system": "urn:clinica:paciente",
            "value": str(paciente["id"]),
        })
    if paciente.get("cpf"):
        patient_identifiers.append({
            "system": "http://rnds.saude.gov.br/fhir/r4/NamingSystem/cpf",
            "value": clean_digits(paciente["cpf"]),
        })
    if paciente.get("cns"):
        patient_identifiers.append({
            "system": "http://rnds.saude.gov.br/fhir/r4/NamingSystem/cns",
            "value": clean_digits(paciente["cns"]),
        })

    sexo_norm = (paciente.get("sexo") or "").strip().lower()
    fhir_gender = _SEX_TO_FHIR_GENDER.get(sexo_norm, "unknown")

    patient_contacts = []
    for resp in paciente.get("responsaveis") or []:
        contact_entry: Dict[str, Any] = {
            "relationship": [
                {
                    "coding": [
                        {
                            "system": "http://terminology.hl7.org/CodeSystem/v2-0131",
                            "code": "N",
                            "display": "Next-of-Kin",
                        }
                    ],
                    "text": resp.get("parentesco") or "Responsável Legal",
                }
            ],
            "name": {"text": resp.get("nome_completo") or "Responsável"},
        }
        if resp.get("contato"):
            contact_entry["telecom"] = [{"system": "phone", "value": resp["contato"]}]
        patient_contacts.append(contact_entry)

    patient_resource: Dict[str, Any] = {
        "resourceType": "Patient",
        "id": patient_uuid,
        "meta": {
            "profile": [
                "http://www.saude.gov.br/fhir/r4/StructureDefinition/BRIndividuo-1.0"
            ]
        },
        "identifier": patient_identifiers,
        "name": [{"use": "official", "text": paciente.get("nome_completo") or "Paciente"}],
        "gender": fhir_gender,
        "birthDate": str(paciente.get("data_nascimento") or "")[:10],
    }
    if patient_contacts:
        patient_resource["contact"] = patient_contacts

    # 3. Practitioner (BRProfissional-1.0)
    practitioner_identifiers: List[Dict[str, Any]] = []
    if autenticacao.get("cns"):
        practitioner_identifiers.append({
            "system": "http://rnds.saude.gov.br/fhir/r4/NamingSystem/cns",
            "value": clean_digits(autenticacao["cns"]),
        })
    if autenticacao.get("registro_profissional"):
        practitioner_identifiers.append({
            "system": "urn:clinica:registro-profissional",
            "value": autenticacao["registro_profissional"],
        })
    if autenticacao.get("crm"):
        practitioner_identifiers.append({
            "system": "http://www.saude.gov.br/fhir/r4/NamingSystem/crm",
            "value": autenticacao["crm"],
        })
    if autenticacao.get("rqe"):
        practitioner_identifiers.append({
            "system": "urn:clinica:rqe",
            "value": autenticacao["rqe"],
        })

    practitioner_resource: Dict[str, Any] = {
        "resourceType": "Practitioner",
        "id": practitioner_uuid,
        "meta": {
            "profile": [
                "http://www.saude.gov.br/fhir/r4/StructureDefinition/BRProfissional-1.0"
            ]
        },
        "identifier": practitioner_identifiers,
        "name": [
            {
                "use": "official",
                "text": autenticacao.get("nome_profissional") or "Profissional Responsável",
            }
        ],
    }
    if autenticacao.get("cbo"):
        practitioner_resource["qualification"] = [
            {
                "code": {
                    "coding": [
                        {
                            "system": "http://www.saude.gov.br/fhir/r4/CodeSystem/BRCBO",
                            "code": clean_digits(autenticacao["cbo"]),
                        }
                    ],
                    "text": f"CBO {clean_digits(autenticacao['cbo'])}",
                }
            }
        ]

    # 4. Condition (quando CID autorizado está presente)
    condition_resource: Optional[Dict[str, Any]] = None
    if documento.get("cid_codigo"):
        cid_class = documento.get("cid_classificacao") or "CID-10"
        cid_code = documento["cid_codigo"]
        if cid_class == "CID-11":
            cid_system = "http://id.who.int/icd/release/11/mms"
            cond_profiles = []
        else:
            cid_system = "http://www.saude.gov.br/fhir/r4/CodeSystem/BRCID10"
            cond_profiles = [
                "http://www.saude.gov.br/fhir/r4/StructureDefinition/BRDiagnosticoCID10"
            ]

        condition_resource = {
            "resourceType": "Condition",
            "id": condition_uuid,
            "clinicalStatus": {
                "coding": [
                    {
                        "system": "http://terminology.hl7.org/CodeSystem/condition-clinical",
                        "code": "active",
                    }
                ]
            },
            "code": {
                "coding": [{"system": cid_system, "code": cid_code}],
                "text": f"{cid_class} - {cid_code}",
            },
            "subject": {"reference": f"urn:uuid:{patient_uuid}"},
        }
        if cond_profiles:
            condition_resource["meta"] = {"profile": cond_profiles}

        aut_resp = documento.get("autorizacao_responsavel_nome")
        aut_data = documento.get("autorizacao_data")
        aut_forma = documento.get("autorizacao_forma")
        if aut_resp or aut_data or aut_forma:
            condition_resource["note"] = [
                {
                    "text": (
                        f"Inclusão de CID autorizada por {aut_resp or 'responsável legal'}"
                        + (f" em {aut_data}" if aut_data else "")
                        + (f" ({aut_forma})" if aut_forma else "")
                        + "."
                    )
                }
            ]

    # 5. Composition (Seções do Parecer Conclusivo)
    sections: List[Dict[str, Any]] = []

    contexto_linhas = []
    if documento.get("tipo_finalidade"):
        contexto_linhas.append(f"Categoria: {documento['tipo_finalidade']}")
    if documento.get("finalidade"):
        contexto_linhas.append(f"Finalidade: {documento['finalidade']}")
    if documento.get("unidade_saude_referencia"):
        contexto_linhas.append(f"Unidade de Saúde de Origem/Destino: {documento['unidade_saude_referencia']}")
    if documento.get("escola"):
        contexto_linhas.append(f"Escola: {documento['escola']}")
    if documento.get("serie"):
        contexto_linhas.append(f"Série/Ano: {documento['serie']}")
    if contexto_linhas:
        sections.append(
            _build_section(
                title="Finalidade e Contexto do Documento",
                code_system="http://loinc.org",
                code="48765-2",
                display="Allergies and adverse reactions Document",
                text="\n".join(contexto_linhas),
            )
        )

    if documento.get("corpo_texto"):
        sections.append(
            _build_section(
                title="Conteúdo do Parecer Clínico",
                code_system="http://loinc.org",
                code="11488-4",
                display="Consult note",
                text=documento["corpo_texto"],
            )
        )
    else:
        if documento.get("historico_desenvolvimento"):
            sections.append(
                _build_section(
                    title="História Clínica e do Desenvolvimento",
                    code_system="http://loinc.org",
                    code="10164-2",
                    display="History of Present illness Narrative",
                    text=documento["historico_desenvolvimento"],
                )
            )
        if documento.get("exame_estado_mental"):
            sections.append(
                _build_section(
                    title="Exame do Estado Mental Infantil",
                    code_system="http://loinc.org",
                    code="10190-7",
                    display="Mental status Narrative",
                    text=documento["exame_estado_mental"],
                )
            )
        if documento.get("hipotese_diagnostica"):
            cond_entries = [{"reference": f"urn:uuid:{condition_uuid}"}] if condition_resource else None
            sections.append(
                _build_section(
                    title="Hipótese Diagnóstica",
                    code_system="http://loinc.org",
                    code="29308-4",
                    display="Diagnosis",
                    text=documento["hipotese_diagnostica"],
                    entries=cond_entries,
                )
            )
        if documento.get("conduta_recomendacoes"):
            sections.append(
                _build_section(
                    title="Conduta e Recomendações",
                    code_system="http://loinc.org",
                    code="18776-5",
                    display="Plan of care note",
                    text=documento["conduta_recomendacoes"],
                )
            )

    if not sections:
        sections.append(
            _build_section(
                title="Parecer Conclusivo",
                code_system="http://loinc.org",
                code="11488-4",
                display="Consult note",
                text=documento.get("finalidade") or "Parecer Conclusivo Emitido",
            )
        )

    composition_title = (
        f"Parecer Conclusivo — {documento['tipo_finalidade']}"
        if documento.get("tipo_finalidade")
        else "Parecer Conclusivo Clínico"
    )

    composition_resource: Dict[str, Any] = {
        "resourceType": "Composition",
        "id": comp_uuid,
        "status": "final",
        "type": {
            "coding": [
                {
                    "system": "http://loinc.org",
                    "code": "11488-4",
                    "display": "Consult note",
                }
            ],
            "text": "Parecer Conclusivo Clínico",
        },
        "subject": {"reference": f"urn:uuid:{patient_uuid}"},
        "date": data_emissao_fhir,
        "author": [{"reference": f"urn:uuid:{practitioner_uuid}"}],
        "title": composition_title,
        "section": sections,
    }
    if org_resource:
        composition_resource["custodian"] = {"reference": f"urn:uuid:{org_uuid}"}

    entries: List[Dict[str, Any]] = [
        {"fullUrl": f"urn:uuid:{comp_uuid}", "resource": composition_resource},
        {"fullUrl": f"urn:uuid:{patient_uuid}", "resource": patient_resource},
        {"fullUrl": f"urn:uuid:{practitioner_uuid}", "resource": practitioner_resource},
    ]
    if org_resource:
        entries.append({"fullUrl": f"urn:uuid:{org_uuid}", "resource": org_resource})
    if condition_resource:
        entries.append({"fullUrl": f"urn:uuid:{condition_uuid}", "resource": condition_resource})

    bundle: Dict[str, Any] = {
        "resourceType": "Bundle",
        "id": str(parecer_id),
        "identifier": {
            "system": "urn:ietf:rfc:3986",
            "value": f"urn:uuid:{parecer_id}",
        },
        "type": "document",
        "timestamp": data_emissao_fhir,
        "entry": entries,
    }

    validate_fhir_bundle(bundle)
    return bundle


def _collect_references(obj: Any, refs: List[str]) -> None:
    if isinstance(obj, dict):
        if "reference" in obj and isinstance(obj["reference"], str):
            refs.append(obj["reference"])
        for val in obj.values():
            _collect_references(val, refs)
    elif isinstance(obj, list):
        for item in obj:
            _collect_references(item, refs)


def validate_fhir_bundle(bundle: Dict[str, Any]) -> None:
    """
    Valida a estrutura HL7 FHIR R4 (Bundle type=document), integridade referencial
    entre os recursos e conformidade dos identificadores nacionais RNDS aplicáveis.
    """
    if bundle.get("resourceType") != "Bundle":
        raise ValueError("Documento FHIR inválido: resourceType deve ser 'Bundle'.")
    if bundle.get("type") != "document":
        raise ValueError("Documento FHIR inválido: Bundle.type deve ser 'document'.")
    if not bundle.get("timestamp"):
        raise ValueError("Documento FHIR inválido: Bundle.timestamp é obrigatório.")
    if not isinstance(bundle.get("identifier"), dict) or not bundle["identifier"].get("value"):
        raise ValueError("Documento FHIR inválido: Bundle.identifier.value é obrigatório.")

    entries = bundle.get("entry")
    if not isinstance(entries, list) or len(entries) < 2:
        raise ValueError("Documento FHIR inválido: Bundle.entry deve conter Composition e recursos referenciados.")

    full_urls = set()
    resources_by_type: Dict[str, List[Dict[str, Any]]] = {}
    for entry in entries:
        full_url = entry.get("fullUrl")
        res = entry.get("resource")
        if not full_url or not isinstance(res, dict):
            raise ValueError("Documento FHIR inválido: cada entrada exige fullUrl e resource.")
        if full_url in full_urls:
            raise ValueError(f"Documento FHIR inválido: fullUrl duplicado ({full_url}).")
        full_urls.add(full_url)
        rtype = res.get("resourceType")
        if not rtype:
            raise ValueError("Documento FHIR inválido: recurso sem resourceType.")
        resources_by_type.setdefault(rtype, []).append(res)

    # Em Bundle type=document, a primeira entrada deve ser obrigatoriamente Composition
    first_res = entries[0]["resource"]
    if first_res.get("resourceType") != "Composition":
        raise ValueError("Documento FHIR inválido: a primeira entrada de um Bundle document deve ser Composition.")
    if first_res.get("status") != "final":
        raise ValueError("Documento FHIR inválido: Composition.status deve ser 'final'.")
    if not first_res.get("title") or not first_res.get("date"):
        raise ValueError("Documento FHIR inválido: Composition exige title e date.")
    if not first_res.get("subject", {}).get("reference"):
        raise ValueError("Documento FHIR inválido: Composition exige subject.reference.")
    if not first_res.get("author"):
        raise ValueError("Documento FHIR inválido: Composition exige ao menos um author.")
    if not first_res.get("section"):
        raise ValueError("Documento FHIR inválido: Composition exige ao menos uma section.")

    # Integridade referencial de todas as referências internas
    refs: List[str] = []
    _collect_references(entries, refs)
    for ref in refs:
        if ref not in full_urls:
            raise ValueError(f"Documento FHIR inválido: referência não resolvida ({ref}).")

    # Validação de Patient e perfis RNDS (CPF/CNS)
    patients = resources_by_type.get("Patient", [])
    if not patients:
        raise ValueError("Documento FHIR inválido: recurso Patient ausente.")
    for pat in patients:
        if not pat.get("name"):
            raise ValueError("Documento FHIR inválido: Patient.name é obrigatório.")
        if not re.match(r"^\d{4}-\d{2}-\d{2}$", str(pat.get("birthDate") or "")):
            raise ValueError("Documento FHIR inválido: Patient.birthDate deve estar no formato YYYY-MM-DD.")
        if pat.get("gender") not in {"male", "female", "other", "unknown"}:
            raise ValueError("Documento FHIR inválido: Patient.gender inválido.")
        for ident in pat.get("identifier") or []:
            sys_url = ident.get("system", "")
            val = ident.get("value", "")
            if sys_url.endswith("/cpf") and not validate_cpf(val):
                raise ValueError("Documento FHIR inválido: CPF do paciente inválido no perfil BRIndividuo.")
            if sys_url.endswith("/cns") and not validate_cns(val):
                raise ValueError("Documento FHIR inválido: CNS do paciente inválido no perfil BRIndividuo.")

    # Validação de Practitioner (CNS/CBO)
    practitioners = resources_by_type.get("Practitioner", [])
    if not practitioners:
        raise ValueError("Documento FHIR inválido: recurso Practitioner ausente.")
    for prac in practitioners:
        if not prac.get("name"):
            raise ValueError("Documento FHIR inválido: Practitioner.name é obrigatório.")
        if not prac.get("identifier"):
            raise ValueError("Documento FHIR inválido: Practitioner exige ao menos um identifier.")
        for ident in prac.get("identifier") or []:
            if ident.get("system", "").endswith("/cns") and not validate_cns(ident.get("value", "")):
                raise ValueError("Documento FHIR inválido: CNS do profissional inválido no perfil BRProfissional.")
        for qual in prac.get("qualification") or []:
            for coding in qual.get("code", {}).get("coding", []):
                if coding.get("system", "").endswith("/BRCBO") and not validate_cbo(coding.get("code", "")):
                    raise ValueError("Documento FHIR inválido: CBO inválido no perfil BRProfissional.")

    # Validação de Organization (CNES)
    for org in resources_by_type.get("Organization", []):
        for ident in org.get("identifier") or []:
            if ident.get("system", "").endswith("/cnes") and not validate_cnes(ident.get("value", "")):
                raise ValueError("Documento FHIR inválido: CNES inválido no perfil BREstabelecimentoSaude.")

    # Validação de Condition (CID)
    for cond in resources_by_type.get("Condition", []):
        codings = cond.get("code", {}).get("coding", [])
        if not codings or not codings[0].get("system") or not codings[0].get("code"):
            raise ValueError("Documento FHIR inválido: Condition.code.coding exige system e code.")
        if not cond.get("subject", {}).get("reference"):
            raise ValueError("Documento FHIR inválido: Condition.subject.reference é obrigatório.")
