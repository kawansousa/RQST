import { RequestData } from '../../../shared/types'

export function generateCurl(request: RequestData, baseUrl?: string, variables: Array<{ key: string; value: string }> = []): string {
    const replaceVars = (str: string) => {
        let result = str || ''
        variables.forEach(({ key, value }: { key: string; value: string }) => {
            const regex = new RegExp(`{{${key}}}`, 'g')
            result = result.replace(regex, value)
        })
        return result
    }

    let fullUrl = replaceVars(request.url)
    if (baseUrl && !request.url.startsWith('http')) {
        const cleanBase = replaceVars(baseUrl).replace(/\/$/, '')
        const cleanUrl = replaceVars(request.url).replace(/^\//, '')
        fullUrl = `${cleanBase}/${cleanUrl}`
    }

    let curl = `curl --location --request ${request.method} '${fullUrl}'`

    // Headers
    request.headers.forEach(({ key, value }: { key: string; value: string }) => {
        if (key && value) {
            curl += ` \\\n--header '${replaceVars(key)}: ${replaceVars(value)}'`
        }
    })

    // Auth
    if (request.auth.type === 'bearer' && request.auth.token) {
        curl += ` \\\n--header 'Authorization: Bearer ${replaceVars(request.auth.token)}'`
    } else if (request.auth.type === 'apikey' && request.auth.key && request.auth.value) {
        curl += ` \\\n--header '${replaceVars(request.auth.key)}: ${replaceVars(request.auth.value)}'`
    }

    // Body
    if (request.method !== 'GET' && request.body) {
        try {
            const body = replaceVars(request.body)
            curl += ` \\\n--data-raw '${body.replace(/'/g, "'\\''")}'`
        } catch (e) {
            // ignore
        }
    }

    return curl
}
