import { api } from './api'

export async function fetchCheckinStatus() {
  return api('/api/checkin/status')
}

export async function verifyCheckin(payload) {
  return api('/api/checkin/verify', { method: 'POST', body: payload })
}

export async function fetchCurrentQr() {
  return api('/api/checkin/qr/current')
}

export async function rotateQr() {
  return api('/api/checkin/qr/rotate', { method: 'POST', body: {} })
}

export function getCurrentPosition(options = {}) {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation is not supported on this device.'))
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
        })
      },
      (err) => reject(new Error(err.message || 'Unable to get location')),
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0,
        ...options,
      }
    )
  })
}
