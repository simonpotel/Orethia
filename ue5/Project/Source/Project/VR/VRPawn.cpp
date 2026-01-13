// Copyright Epic Games, Inc. All Rights Reserved.

#include "VR/VRPawn.h"
#include "Engine/Engine.h"
#include "HeadMountedDisplayFunctionLibrary.h"
#include "Kismet/GameplayStatics.h"

AVRPawn::AVRPawn()
{
	PrimaryActorTick.bCanEverTick = true;

	VROrigin = CreateDefaultSubobject<USceneComponent>(TEXT("VROrigin"));
	RootComponent = VROrigin;

	VRCamera = CreateDefaultSubobject<UCameraComponent>(TEXT("VRCamera"));
	VRCamera->SetupAttachment(VROrigin);
	VRCamera->bLockToHmd = true;
}

void AVRPawn::BeginPlay()
{
	Super::BeginPlay();

	UHeadMountedDisplayFunctionLibrary::SetTrackingOrigin(EHMDTrackingOrigin::Stage);
	
	EnablePassthrough(true);
}

void AVRPawn::Tick(float DeltaTime)
{
	Super::Tick(DeltaTime);
}

void AVRPawn::EnablePassthrough(bool bEnable)
{
	bPassthroughEnabled = bEnable;

	if (GEngine)
	{
		if (bEnable)
		{
			GEngine->Exec(GetWorld(), TEXT("xr.EnableMixedReality 1"));
			GEngine->Exec(GetWorld(), TEXT("vr.bEnablePassthrough 1"));
			GEngine->AddOnScreenDebugMessage(-1, 5.0f, FColor::Green, TEXT("Passthrough Enabled - AR Mode"));
		}
		else
		{
			GEngine->Exec(GetWorld(), TEXT("xr.EnableMixedReality 0"));
			GEngine->Exec(GetWorld(), TEXT("vr.bEnablePassthrough 0"));
			GEngine->AddOnScreenDebugMessage(-1, 5.0f, FColor::Yellow, TEXT("Passthrough Disabled - VR Mode"));
		}
	}
}
