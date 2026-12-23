//! The D-ORG09 checks of the kick, rank, officer-note, rank-editor and invite
//! handlers: thin calls into the verified
//! [`org_authority_kernel`](cimmeria_entity::organization::org_authority_kernel),
//! which decides, and the mapping of its verdicts to [`OrgReject`].
//!
//! Every value passed in was read under ORG-LOCK in the caller's transaction.

use cimmeria_entity::organization::org_authority_kernel::{self as rules, MemberRef, OrgVerdict};
use cimmeria_entity::organization::{OrgPermission, OrgRank, OrgType};

use super::targets::MemberTarget;
use super::telemetry::OrgReject;
use super::OrgPlayer;
use crate::base::organization::api::OrgAccess;

/// `Ok` for `Allowed`, else the refusal. `pinned` is what the caller reports
/// for the `Leader` rank.
fn decide(verdict: OrgVerdict, pinned: OrgReject) -> Result<(), OrgReject> {
    match verdict {
        OrgVerdict::Allowed => Ok(()),
        OrgVerdict::MissingPermission => Err(OrgReject::MissingPermission),
        OrgVerdict::NoTarget => Err(OrgReject::TargetNotMember),
        OrgVerdict::SelfTarget => Err(OrgReject::SelfTarget),
        OrgVerdict::RankTooLow => Err(OrgReject::RankTooLow),
        OrgVerdict::OwnRank => Err(OrgReject::OwnRank),
        OrgVerdict::RankNotInType => Err(OrgReject::RankNotInType),
        OrgVerdict::RankUnchanged => Err(OrgReject::RankUnchanged),
        OrgVerdict::LeaderPinned | OrgVerdict::NeedsLeader => Err(pinned),
        OrgVerdict::AlreadyMember => Err(OrgReject::AlreadyMember),
        OrgVerdict::AlreadyInType => Err(OrgReject::AlreadyInOrgType),
    }
}

/// Kick `target` (`needed` = `Eject`) or write an officer note on them
/// (`OfficerNotes`). A caller whose actor lacks the bit has not looked for the
/// target, and passes `None`.
pub(super) fn act_on_member(
    access: &OrgAccess,
    player: &OrgPlayer,
    needed: OrgPermission,
    target: Option<&MemberTarget>,
) -> Result<(), OrgReject> {
    let target = target.map(|t| MemberRef {
        player_id: t.player_id,
        rank: t.rank.as_u8(),
    });
    decide(
        rules::act_on_member(
            access.permissions().bits(),
            needed.bits(),
            player.player_id,
            access.rank().as_u8(),
            target,
        ),
        OrgReject::RankTooLow,
    )
}

/// Move `target` to the raw wire rank `wanted`. Returns the rank to store.
pub(super) fn change_rank(
    access: &OrgAccess,
    player: &OrgPlayer,
    target: &MemberTarget,
    wanted: u8,
) -> Result<OrgRank, OrgReject> {
    decide(
        rules::change_rank(
            access.org_type().into(),
            access.permissions().bits(),
            OrgPermission::PROMOTE.bits(),
            OrgPermission::DEMOTE.bits(),
            access.rank().as_u8(),
            target.player_id == player.player_id,
            target.rank.as_u8(),
            wanted,
        ),
        OrgReject::LeaderNotAssignable,
    )?;
    OrgRank::try_from(wanted).map_err(|_| OrgReject::RankNotInType)
}

/// A GM moves a member at `current` to the raw rank `wanted`.
pub(super) fn gm_change_rank(
    org_type: OrgType,
    current: OrgRank,
    wanted: u8,
) -> Result<OrgRank, OrgReject> {
    decide(
        rules::gm_change_rank(org_type.into(), current.as_u8(), wanted),
        OrgReject::LeaderNotAssignable,
    )?;
    OrgRank::try_from(wanted).map_err(|_| OrgReject::RankNotInType)
}

/// Edit the permissions (`AlterPerms`) of the raw wire rank `rank`. The
/// `Leader` row is refused for everyone (D-ORG08).
pub(super) fn edit_rank_permissions(access: &OrgAccess, rank: i32) -> Result<OrgRank, OrgReject> {
    edit_rank_row(access, rank, OrgPermission::ALTER_PERMS, true)
}

/// Edit the name (`RankNames`) of the raw wire rank `rank`.
pub(super) fn edit_rank_name(access: &OrgAccess, rank: i32) -> Result<OrgRank, OrgReject> {
    edit_rank_row(access, rank, OrgPermission::RANK_NAMES, false)
}

fn edit_rank_row(
    access: &OrgAccess,
    rank: i32,
    needed: OrgPermission,
    leader_pinned: bool,
) -> Result<OrgRank, OrgReject> {
    decide(
        rules::edit_rank_row(
            access.org_type().into(),
            access.permissions().bits(),
            needed.bits(),
            access.rank().as_u8(),
            rank,
            leader_pinned,
        ),
        OrgReject::LeaderRowPinned,
    )?;
    OrgRank::try_from(rank).map_err(|_| OrgReject::RankNotInType)
}

/// Invite a character already in `in_org` of the organization's type, if any.
/// A caller whose actor lacks `Invite` has not looked, and passes `None`.
pub(super) fn invite(access: &OrgAccess, in_org: Option<i32>) -> Result<(), OrgReject> {
    decide(
        rules::invite(
            access.permissions().bits(),
            OrgPermission::INVITE.bits(),
            access.org_id(),
            in_org,
        ),
        OrgReject::RankTooLow,
    )
}
