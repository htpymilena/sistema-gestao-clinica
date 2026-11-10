import re


def clean_cpf(cpf: str) -> str:
    """Remove pontuação e caracteres não numéricos do CPF."""
    if not cpf:
        return ""
    return re.sub(r"\D", "", cpf)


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
