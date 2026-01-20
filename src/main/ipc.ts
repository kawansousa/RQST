import { ipcMain, app } from 'electron'
import fs from 'fs'
import path from 'path'
import { AppData } from '../shared/types'

const DATA_FILE = path.join(app.getPath('userData'), 'insomnia-data.json')

export function setupIpc() {
    ipcMain.handle('save-data', async (_, data: AppData) => {
        try {
            fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2))
            return { success: true }
        } catch (error) {
            console.error('Failed to save data:', error)
            return { success: false, error: String(error) }
        }
    })

    ipcMain.handle('load-data', async (): Promise<AppData | null> => {
        try {
            if (fs.existsSync(DATA_FILE)) {
                const content = fs.readFileSync(DATA_FILE, 'utf-8')
                return JSON.parse(content)
            }
            return null
        } catch (error) {
            console.error('Failed to load data:', error)
            return null
        }
    })
}
