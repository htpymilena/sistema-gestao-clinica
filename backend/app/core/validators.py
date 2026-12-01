import re
from typing import Optional


def clean_digits(value: Optional[str]) -> str:
    """Remove pontuação e caracteres não numéricos de um documento/código."""
    if not value:
        return ""
    return re.sub(r"\D", "", value)


def clean_cpf(cpf: Optional[str]) -> str:
    """Remove pontuação e caracteres não numéricos do CPF."""
    return clean_digits(cpf)


def validate_cpf(cpf: str) -> bool:
    """
    Valida um número de CPF calculando os dois dígitos verificadores (módulo 11).
    Rejeita sequências conhecidas de dígitos repetidos e tamanhos diferentes de 11 dígitos.
    """
    digits = clean_cpf(cpf)

    if len(digits) != 11:
        return False

    # Rejeita CPFs com todos os dígitos iguais (ex: 000.000.000-00, 111.111.111-11)
    if digits == digits[0] * 11:
        return False

    # Primeiro dígito verificador
    soma = sum(int(digits[i]) * (10 - i) for i in range(9))
    resto = (soma * 10) % 11
    primeiro_digito = 0 if resto in (10, 11) else resto

    if int(digits[9]) != primeiro_digito:
        return False

    # Segundo dígito verificador
    soma = sum(int(digits[i]) * (11 - i) for i in range(10))
    resto = (soma * 10) % 11
    segundo_digito = 0 if resto in (10, 11) else resto

    if int(digits[10]) != segundo_digito:
        return False

    return True


def format_cpf(cpf: str) -> str:
    """Formata uma string de 11 dígitos no padrão XXX.XXX.XXX-XX."""
    digits = clean_cpf(cpf)
    if len(digits) != 11:
        return cpf
    return f"{digits[:3]}.{digits[3:6]}.{digits[6:9]}-{digits[9:]}"


def validate_cns(cns: str) -> bool:
    """
    Valida um número de Cartão Nacional de Saúde (CNS) de 15 dígitos
    segundo o algoritmo oficial do Ministério da Saúde / DATASUS.
    """
    digits = clean_digits(cns)
    if len(digits) != 15:
        return False

    if digits == digits[0] * 15:
        return False

    first = digits[0]
    if first in ("1", "2"):
        pis = digits[:11]
        soma = sum(int(pis[i]) * (15 - i) for i in range(11))
        resto = soma % 11
        dv = 11 - resto
        if dv == 11:
            dv = 0
        if dv == 10:
            soma_alt = soma + 2
            resto_alt = soma_alt % 11
            dv_alt = 11 - resto_alt
            resultado = f"{pis}001{dv_alt}"
        else:
            resultado = f"{pis}000{dv}"
        return resultado == digits

    if first in ("7", "8", "9"):
        soma = sum(int(digits[i]) * (15 - i) for i in range(15))
        return soma % 11 == 0

    return False


def format_cns(cns: str) -> str:
    """Formata uma string de 15 dígitos no padrão XXX XXXX XXXX XXXX."""
    digits = clean_digits(cns)
    if len(digits) != 15:
        return cns
    return f"{digits[:3]} {digits[3:7]} {digits[7:11]} {digits[11:]}"


def validate_cnes(cnes: str) -> bool:
    """Valida um código CNES (7 dígitos numéricos não zerados)."""
    digits = clean_digits(cnes)
    return len(digits) == 7 and digits != "0000000"


def format_cnes(cnes: str) -> str:
    """Normaliza o CNES para 7 dígitos numéricos."""
    digits = clean_digits(cnes)
    return digits if len(digits) == 7 else cnes


def validate_cbo(cbo: str) -> bool:
    """Valida um código CBO (6 dígitos numéricos não zerados, com ou sem hífen)."""
    digits = clean_digits(cbo)
    return len(digits) == 6 and digits != "000000"


def format_cbo(cbo: str) -> str:
    """Normaliza o código CBO para 6 dígitos numéricos (ex: 223810)."""
    digits = clean_digits(cbo)
    return digits if len(digits) == 6 else cbo
