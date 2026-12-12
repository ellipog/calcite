---
title: Como empacotar um plugin nativo
description: Criação, verificação e instalação de um arquivo .calcite a partir de uma biblioteca nativa do Calx e seu manifesto.
---

# Como empacotar um plugin nativo

Em uma pasta fora de `plugins/`, coloque o plugin Calx já compilado para Linux x86-64 (`libhello.so`) e o `plugin.toml` correspondente em UTF-8. O exemplo usa o manifesto a seguir. Mantenha o ID, a versão, a versão da API, as dependências e as capacidades do seu plugin.

```toml
id = "hello"
version = "1.0.0"
api_version = "1.0"
```

## Versões no diretório de plugins {#plugin-directory-versions}

Para publicar no diretório, use `version = "1.2.3"` em `plugin.toml`, não `version = "v1.2.3"`. O analisador do manifesto ignora o `v` inicial ao comparar versões, mas o esquema do diretório exige que `approval.version` comece com um dígito.

A aprovação exige uma correspondência exata entre os dados aprovados e o ID do plugin, o texto da versão no manifesto (incluindo o sufixo `+build`, se houver) e o SHA-256 do arquivo `.calcite`. Se o manifesto indicar `v1.2.3`, corrija a versão antes de empacotar. Se o arquivo já tiver sido aprovado, empacote-o novamente e solicite uma nova aprovação. Não remova o `v` apenas da entrada do diretório.

## Criar e inspecionar o arquivo {#create-and-inspect-the-archive}

Execute estes comandos com `zip` e `unzip` do Info-ZIP. Use uma pasta `package/` nova a cada vez, pois atualizar um ZIP existente pode deixar binários antigos no arquivo. Se `mkdir` falhar, pare e escolha outra pasta nova.

```sh
mkdir package && mkdir package/native &&
cp plugin.toml package/ &&
cp libhello.so package/native/linux-x64.so &&
(cd package && zip hello.calcite plugin.toml native/linux-x64.so) &&
unzip -t package/hello.calcite &&
unzip -Z1 package/hello.calcite &&
unzip -p package/hello.calcite plugin.toml
```

Confira se o teste de integridade passou e se o manifesto exibido corresponde ao original. A listagem deve conter apenas estes dois caminhos, sem o prefixo `package/`:

```text
plugin.toml
native/linux-x64.so
```

## Escolher a plataforma {#choose-the-target}

O Calcite procura o caminho exato para o sistema operacional e a CPU do servidor. Para incluir várias plataformas, copie a biblioteca compilada para cada uma para o caminho correspondente e liste todos os arquivos no comando `zip`. Renomear a biblioteca não muda a plataforma de destino.

| OS | x86-64 | ARM64 |
| --- | --- | --- |
| Linux | `native/linux-x64.so` | `native/linux-arm64.so` |
| Windows | `native/windows-x64.dll` | `native/windows-arm64.dll` |
| macOS | `native/macos-x64.dylib` | `native/macos-arm64.dylib` |

## Instalar e verificar a confiança {#install-and-check-trust}

Com o servidor parado, copie apenas `package/hello.calcite` para `plugins/hello.calcite` na pasta do servidor. Não descompacte o arquivo. Para evitar duplicatas, deixe fora de `plugins/` as bibliotecas avulsas, as pastas de código-fonte e os pacotes antigos com o mesmo ID.

Se o Calcite recusar a biblioteca pré-compilada, procure o ID do manifesto em [calcite.properties](../guide/configuration.md). `trusted-source-plugins` permite compilar localmente com `--safe-only` quando a compilação a partir do código-fonte está habilitada. Essa opção não autoriza bibliotecas pré-compiladas, nem com `--dev`.

O código nativo pode ser executado assim que a biblioteca é aberta. `trusted-plugins` concede todas as capacidades solicitadas e confia no ID, não em um arquivo específico. Só adicione o ID à lista separada por vírgulas se confiar no binário (`trusted-plugins=hello` se a lista estiver vazia). Verifique cada substituição antes de reiniciar. Confira no log de inicialização se `hello` foi carregado no ambiente de execução nativo.
