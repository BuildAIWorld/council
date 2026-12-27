import { groupThreshold, motionKind, officeName } from '@myaiworld/vara/council'
import type { Action, Preview } from '@myaiworld/vara/council'
import { AccountId, Facts } from '@/project/ui/Facts'
import type { View } from '@/project/session/view'
import { previewLimits } from '../governance/parameters'
import { ManagementDiff } from './ManagementDiff'
import { managed, type ManagementCopy } from './managementCopy'

import { timing } from './tasks'

export function Review({
  view,
  m,
  duties,
  preview,
  active,
  busy,
  sign,
  back,
}: {
  view: View
  m: ManagementCopy
  duties: string[]
  preview: Preview
  active: boolean
  busy: boolean
  back?: () => void
  sign: () => Promise<void>
}) {
  const { l, pin } = view
  const { intent: terms, action } = preview
  const authority = preview.details ?? {}
  const label = (name: Action) => (managed(name) ? m(name) : l(name))
  const account = (value: string) => <AccountId key={value} value={value} l={l} full />
  const schedule = previewLimits(preview)
  const proposal = ['technical', 'approve', 'joint', 'execute'].includes(action)
  if (!terms) return <p role="alert">{l('unverified')}</p>
  const recipient = terms.target ?? authority.evidence?.to
  return (
    <>
      <h3>
        {label(preview.action)}{' '}
        {terms.execute !== undefined && ' · ' + l(terms.execute ? 'release' : 'announce')}
      </h3>
      <ManagementDiff terms={terms} preview={preview} view={view} m={m} />
      {terms.rules && <p>{m('ruleNote')}</p>}
      <Facts
        rows={[
          [l('world'), pin.root.origin],
          [l('address'), account(preview.signer)],
          [l('my'), duties.join(' / ') || l('guest')],
          [
            l('target'),
            recipient
              ? account(recipient)
              : !schedule && (proposal || action === 'grant' || action === 'revoke' || action === 'relay')
                ? authority.workshop
                : preview.target === pin.root.project ? account(preview.target) : preview.target,
          ],
          [
            terms.rules ? l('scheduleDetails') : l('changes'),
            terms.rules ? (
              <details>
                <summary>{l('newId')}</summary>
                <code>{terms.hash}</code>
              </details>
            ) : terms.value
              ? terms.value + ' TVARA'
              : (terms.members?.map(account) ??
                terms.hash ??
                (terms.role
                  ? officeName(terms.role) === 'technical'
                    ? l('technical')
                    : 'G1'
                  : terms.id
                    ? '#' + terms.id
                    : label(terms.action))),
          ],
          ['Hash', preview.digest],
          [l('fee'), preview.fee + ' TVARA'],
          ['Gas', preview.gas],
          [l('earliest'), timing(preview, l('native'))],
          [l('until'), l('native') + ' ' + preview.validBefore],
        ]}
      />

      {authority.group && (
        <Facts
          rows={[
            [l('threshold'), groupThreshold(authority.group) ?? '—'],
            [l(action === 'reject' ? 'veto' : 'control'), account(authority.group.delegate)],
            [
              l('spendable'),
              authority.spendable === undefined ? '—' : authority.spendable + ' TVARA',
            ],
          ]}
        />
      )}
      {motionKind(authority.evidence?.action ?? 0) === 'succession' && (
        <p>{m('replaceWorkshop')}</p>
      )}
      {schedule && <p>{l('limitNote')}</p>}
      {!schedule &&
        motionKind(authority.evidence?.action ?? 0) !== 'succession' &&
        (proposal || action === 'grant' || action === 'revoke') && (
          <p>
            {l(
              motionKind(authority.evidence?.action ?? 0) === 'revoke' || action === 'revoke'
                ? 'stopFuture'
                : 'grantTerms',
            )}
          </p>
        )}
      <details>
        <summary>{l('original')}</summary>
        <Facts
          rows={[
            ['Call', preview.call],
            [l('hash'), preview.at],
            ['Program / P', preview.target],
          ]}
        />
        <code>{preview.params}</code>
        <br />
        <code>{preview.authorization}</code>
      </details>
      <div className={back ? 'panel-footer' : undefined}>
        {back && (
          <button disabled={busy} type="button" className="secondary" onClick={back}>
            {l('editAgain')}
          </button>
        )}
        <button
          type="button"
          className="sign"
          disabled={busy || !active}
          onClick={() => void sign()}
        >
          {active ? l('sign') : l('expired')}
        </button>
      </div>
    </>
  )
}
