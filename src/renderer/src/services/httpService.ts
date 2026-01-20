import axios, { AxiosRequestConfig, AxiosResponse } from 'axios'
import { RequestData } from '../../../shared/types'

export interface RequestResult {
    status: number;
    statusText: string;
    data: any;
    headers: Record<string, string>;
    time: number;
    size: number;
}

export async function executeRequest(
    request: RequestData,
    signal?: AbortSignal,
    baseUrl?: string,
    variables: Array<{ key: string; value: string }> = []
): Promise<RequestResult> {
    const startTime = Date.now()

    const replaceVars = (str: string) => {
        let result = str || ''
        variables.forEach(({ key, value }) => {
            const regex = new RegExp(`{{${key}}}`, 'g')
            result = result.replace(regex, value)
        })
        return result
    }

    // Concatenate base URL if provided
    let fullUrl = replaceVars(request.url)
    if (baseUrl && !request.url.startsWith('http')) {
        const cleanBase = replaceVars(baseUrl).replace(/\/$/, '')
        const cleanUrl = replaceVars(request.url).replace(/^\//, '')
        fullUrl = `${cleanBase}/${cleanUrl}`
    }

    let requestData = undefined;
    if (request.method !== 'GET' && request.body) {
        try {
            requestData = JSON.parse(request.body)
        } catch (e) {
            requestData = request.body
        }
    }

    const config: AxiosRequestConfig = {
        method: request.method,
        url: fullUrl,
        headers: request.headers.reduce((acc, { key, value }) => {
            if (key) acc[replaceVars(key)] = replaceVars(value)
            return acc
        }, {} as Record<string, string>),
        params: request.params.reduce((acc, { key, value }) => {
            if (key) acc[replaceVars(key)] = replaceVars(value)
            return acc
        }, {} as Record<string, string>),
        data: typeof requestData === 'string' ? replaceVars(requestData) : requestData,
        validateStatus: () => true, // Don't throw on error statuses
        timeout: 30000, // 30s timeout
        signal
    }

    // Auth
    if (request.auth.type === 'bearer' && request.auth.token) {
        config.headers = { ...config.headers, Authorization: `Bearer ${replaceVars(request.auth.token)}` }
    } else if (request.auth.type === 'apikey' && request.auth.key && request.auth.value) {
        config.headers = { ...config.headers, [replaceVars(request.auth.key)]: replaceVars(request.auth.value) }
    }

    try {
        const response: AxiosResponse = await axios(config)
        const endTime = Date.now()

        return {
            status: response.status,
            statusText: response.statusText,
            data: response.data,
            headers: response.headers as Record<string, string>,
            time: endTime - startTime,
            size: JSON.stringify(response.data).length
        }
    } catch (error: any) {
        const endTime = Date.now()
        if (axios.isCancel(error)) {
            throw error
        }
        return {
            status: error.response?.status || 0,
            statusText: error.response?.statusText || error.message || 'Network Error',
            data: error.response?.data || null,
            headers: (error.response?.headers as Record<string, string>) || {},
            time: endTime - startTime,
            size: 0
        }
    }
}
