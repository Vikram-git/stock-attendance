function randomCode(length = 6) {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' // no confusing 0/O/1/I
  let out = ''
  for (let i = 0; i < length; i += 1) {
    out += alphabet[Math.floor(Math.random() * alphabet.length)]
  }
  return out
}

export function haversineMeters(lat1, lon1, lat2, lon2) {
  const toRad = (d) => (d * Math.PI) / 180
  const R = 6371000
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(a))
}

export async function getAppSettings(db) {
  const { data } = await db.from('app_settings').select('*').limit(1).maybeSingle()
  return data
}

export async function deactivateExpiredTokens(db) {
  await db
    .from('checkin_tokens')
    .update({ is_active: false })
    .eq('is_active', true)
    .lt('expires_at', new Date().toISOString())
}

export async function getActiveToken(db, purpose = 'checkin') {
  await deactivateExpiredTokens(db)
  const { data } = await db
    .from('checkin_tokens')
    .select('*')
    .eq('is_active', true)
    .eq('purpose', purpose)
    .gt('expires_at', new Date().toISOString())
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  return data
}

export async function rotateCheckinToken(db, managerId, rotateSeconds = 45, purpose = 'checkin') {
  await deactivateExpiredTokens(db)

  // Deactivate only tokens for this purpose so check-in and check-out can both stay live
  await db
    .from('checkin_tokens')
    .update({ is_active: false })
    .eq('is_active', true)
    .eq('purpose', purpose)

  let code = randomCode(6)
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const expiresAt = new Date(Date.now() + Math.max(20, rotateSeconds) * 1000).toISOString()
    const { data, error } = await db
      .from('checkin_tokens')
      .insert({
        code,
        created_by: managerId,
        expires_at: expiresAt,
        is_active: true,
        purpose,
      })
      .select()
      .single()

    if (!error) return data
    if (error.code === '23505') {
      code = randomCode(6)
      continue
    }
    throw error
  }
  throw new Error(`Failed to generate unique ${purpose} code`)
}

export async function ensureGateTokens(db, managerId, rotateSeconds = 45) {
  const purposes = ['checkin', 'checkout']
  const tokens = {}
  for (const purpose of purposes) {
    let token = await getActiveToken(db, purpose)
    const needsRotate =
      !token || new Date(token.expires_at).getTime() - Date.now() < 8000
    if (needsRotate) {
      token = await rotateCheckinToken(db, managerId, rotateSeconds, purpose)
    }
    tokens[purpose] = token
  }
  return tokens
}

export async function rotateGateTokens(db, managerId, rotateSeconds = 45) {
  return {
    checkin: await rotateCheckinToken(db, managerId, rotateSeconds, 'checkin'),
    checkout: await rotateCheckinToken(db, managerId, rotateSeconds, 'checkout'),
  }
}

export function serializeToken(token) {
  if (!token) return null
  return {
    id: token.id,
    code: token.code,
    purpose: token.purpose || 'checkin',
    expires_at: token.expires_at,
    created_at: token.created_at,
  }
}

export async function validateToken(db, code, expectedPurpose = null) {
  await deactivateExpiredTokens(db)
  const normalized = String(code || '').trim().toUpperCase()
  if (!normalized) return { ok: false, error: 'Bakery QR code is required' }

  const { data: token } = await db
    .from('checkin_tokens')
    .select('*')
    .eq('code', normalized)
    .eq('is_active', true)
    .maybeSingle()

  if (!token) {
    return { ok: false, error: 'Invalid or expired bakery QR code. Ask manager to show a fresh code.' }
  }
  if (new Date(token.expires_at).getTime() < Date.now()) {
    await db.from('checkin_tokens').update({ is_active: false }).eq('id', token.id)
    return { ok: false, error: 'This QR code has expired. Scan the latest bakery QR.' }
  }
  if (token.max_uses != null && token.used_count >= token.max_uses) {
    return { ok: false, error: 'This QR code has reached its use limit.' }
  }
  const purpose = token.purpose || 'checkin'
  if (expectedPurpose && purpose !== expectedPurpose) {
    return {
      ok: false,
      error:
        expectedPurpose === 'checkout'
          ? 'That is a check-in QR. Scan the Check-Out QR to leave.'
          : 'That is a check-out QR. Scan the Check-In QR to mark present.',
    }
  }
  return { ok: true, token: { ...token, purpose } }
}

export function validateGeofence(settings, latitude, longitude) {
  if (!settings?.require_geofence) {
    return { ok: true, skipped: true }
  }
  if (settings.bakery_latitude == null || settings.bakery_longitude == null) {
    return { ok: false, error: 'Geofence is enabled but bakery location is not configured by manager.' }
  }
  if (latitude == null || longitude == null || Number.isNaN(Number(latitude)) || Number.isNaN(Number(longitude))) {
    return { ok: false, error: 'Location permission is required for check-in at the bakery.' }
  }

  const distance = haversineMeters(
    Number(settings.bakery_latitude),
    Number(settings.bakery_longitude),
    Number(latitude),
    Number(longitude)
  )
  const radius = Number(settings.geofence_radius_meters || 100)
  if (distance > radius) {
    return {
      ok: false,
      error: `You appear to be ${Math.round(distance)}m away from the bakery. Check-in is only allowed within ${radius}m.`,
      distance,
    }
  }
  return { ok: true, distance }
}
