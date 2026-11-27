function todayISO() {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export async function recordCheckIn(db, profile, meta = {}) {
  const attendanceDate = todayISO()
  const now = new Date().toISOString()

  const { data: existing } = await db
    .from('attendance')
    .select('*')
    .eq('employee_id', profile.id)
    .eq('attendance_date', attendanceDate)
    .maybeSingle()

  if (existing) {
    return {
      attendance: existing,
      isNew: false,
      message: 'Attendance already recorded for today. Original check-in time preserved.',
    }
  }

  const payload = {
    employee_id: profile.id,
    attendance_date: attendanceDate,
    status: 'present',
    check_in_time: now,
    checkin_method: meta.checkin_method || 'qr',
    checkin_latitude: meta.latitude ?? null,
    checkin_longitude: meta.longitude ?? null,
    checkin_accuracy_m: meta.accuracy ?? null,
    checkin_token_id: meta.token_id ?? null,
    client_ip: meta.client_ip ?? null,
  }

  const { data, error } = await db
    .from('attendance')
    .insert(payload)
    .select()
    .single()

  if (error) {
    if (error.code === '23505') {
      const { data: again } = await db
        .from('attendance')
        .select('*')
        .eq('employee_id', profile.id)
        .eq('attendance_date', attendanceDate)
        .single()
      return {
        attendance: again,
        isNew: false,
        message: 'Attendance already recorded for today.',
      }
    }
    throw error
  }

  return {
    attendance: data,
    isNew: true,
    message: 'Attendance recorded successfully.',
  }
}

export async function getSettings(db) {
  const { data } = await db.from('app_settings').select('*').limit(1).maybeSingle()
  return data || {
    working_days: [1, 2, 3, 4, 5, 6],
    weekly_offs: [0],
    default_low_stock_threshold: 10,
  }
}
